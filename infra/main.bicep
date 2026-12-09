targetScope = 'resourceGroup'

@description('Azure region for the app and its Container Apps environment.')
param location string = resourceGroup().location

@description('Globally unique Container App name, 2-32 lowercase letters, numbers, or hyphens.')
@minLength(2)
@maxLength(32)
param appName string

@description('Image reference in a registry accessible to Azure Container Apps.')
param image string

@description('Canonical HTTPS origin registered as the OIDC callback origin.')
param appOrigin string

@description('Name of the issued Container Apps environment managed certificate for the appOrigin hostname. Omit for the default Azure hostname.')
param managedCertificateName string = ''

@description('Single-tenant Entra application client ID.')
param oidcClientId string

@description('Entra tenant containing the application.')
param oidcTenantId string = tenant().tenantId

@description('Trusted Entra object ID of the initial organization administrator.')
param bootstrapAdminObjectId string

@secure()
@minLength(43)
param sessionSecret string

@secure()
param oidcClientSecret string

@description('Registry username for a private image. Leave empty for public images.')
param registryUsername string = ''

@secure()
@description('Registry pull token for a private image. For GHCR, use a read:packages token.')
param registryPassword string = ''

@description('Upper bound for app replicas to limit unexpected scale-out.')
@minValue(1)
@maxValue(5)
param maxReplicas int = 2

@description('Replicas kept running at all times. 1 avoids cold starts; 0 scales to zero when idle. Must not exceed maxReplicas.')
@minValue(0)
@maxValue(5)
param minReplicas int = 1

var environmentName = '${appName}-env'

resource identity 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: '${appName}-identity'
  location: location
}

resource storage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: 'oi${uniqueString(resourceGroup().id, appName)}'
  location: location
  kind: 'StorageV2'
  sku: {
    name: 'Standard_LRS'
  }
  properties: {
    accessTier: 'Hot'
    minimumTlsVersion: 'TLS1_2'
    supportsHttpsTrafficOnly: true
    allowBlobPublicAccess: false
    allowSharedKeyAccess: false
    defaultToOAuthAuthentication: true
    allowCrossTenantReplication: false
  }
}

resource blobs 'Microsoft.Storage/storageAccounts/blobServices@2023-05-01' = {
  parent: storage
  name: 'default'
  properties: {
    isVersioningEnabled: true
    deleteRetentionPolicy: {
      enabled: true
      days: 30
    }
    containerDeleteRetentionPolicy: {
      enabled: true
      days: 30
    }
  }
}

resource containers 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = [for name in ['platform', 'media']: {
  parent: blobs
  name: name
  properties: {
    publicAccess: 'None'
  }
}]

resource blobAccess 'Microsoft.Authorization/roleAssignments@2022-04-01' = [for (name, i) in ['platform', 'media']: {
  scope: containers[i]
  name: guid(containers[i].id, identity.id, 'blob-contributor')
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', 'ba92f5b4-2d11-453d-a403-e96b0029c9fe')
    principalId: identity.properties.principalId
    principalType: 'ServicePrincipal'
  }
}]

resource retention 'Microsoft.Storage/storageAccounts/managementPolicies@2023-05-01' = {
  parent: storage
  name: 'default'
  properties: {
    policy: {
      rules: [
        {
          name: 'expire-old-versions'
          enabled: true
          type: 'Lifecycle'
          definition: {
            filters: {
              blobTypes: ['blockBlob']
            }
            actions: {
              version: {
                delete: {
                  daysAfterCreationGreaterThan: 30
                }
              }
            }
          }
        }
      ]
    }
  }
}

resource environment 'Microsoft.App/managedEnvironments@2024-03-01' = {
  name: environmentName
  location: location
  tags: {
    application: 'OpenInnovation'
    environment: 'development'
  }
  properties: {
    appLogsConfiguration: {
      // ARM uses an empty destination to disable persisted logs, not the CLI value "none".
      destination: ''
    }
  }
}

resource app 'Microsoft.App/containerApps@2024-03-01' = {
  name: appName
  location: location
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: {
      '${identity.id}': {}
    }
  }
  dependsOn: [blobAccess]
  tags: {
    application: 'OpenInnovation'
    environment: 'development'
  }
  properties: {
    managedEnvironmentId: environment.id
    configuration: {
      activeRevisionsMode: 'Single'
      secrets: concat([
        {
          name: 'session-secret'
          value: sessionSecret
        }
        {
          name: 'oidc-client-secret'
          value: oidcClientSecret
        }
      ], !empty(registryUsername) ? [
        {
          name: 'registry-password'
          value: registryPassword
        }
      ] : [])
      registries: !empty(registryUsername) ? [
        {
          server: split(image, '/')[0]
          username: registryUsername
          passwordSecretRef: 'registry-password'
        }
      ] : []
      ingress: {
        external: true
        allowInsecure: false
        targetPort: 3000
        transport: 'auto'
        customDomains: empty(managedCertificateName) ? null : [
          {
            name: parseUri(appOrigin).host
            bindingType: 'SniEnabled'
            certificateId: resourceId('Microsoft.App/managedEnvironments/managedCertificates', environmentName, managedCertificateName)
          }
        ]
        traffic: [
          {
            latestRevision: true
            weight: 100
          }
        ]
      }
    }
    template: {
      containers: [
        {
          name: 'openinnovation'
          image: image
          resources: {
            cpu: json('0.5')
            memory: '1Gi'
          }
          env: [
            {
              name: 'NODE_ENV'
              value: 'production'
            }
            {
              name: 'PORT'
              value: '3000'
            }
            {
              name: 'APP_ORIGIN'
              value: appOrigin
            }
            {
              name: 'AZURE_CLIENT_ID'
              value: identity.properties.clientId
            }
            {
              name: 'AZURE_STORAGE_BLOB_ENDPOINT'
              value: storage.properties.primaryEndpoints.blob
            }
            {
              name: 'OIDC_TENANT_ID'
              value: oidcTenantId
            }
            {
              name: 'OIDC_CLIENT_ID'
              value: oidcClientId
            }
            {
              name: 'BOOTSTRAP_ADMIN_OBJECT_ID'
              value: bootstrapAdminObjectId
            }
            {
              name: 'SESSION_SECRET'
              secretRef: 'session-secret'
            }
            {
              name: 'OIDC_CLIENT_SECRET'
              secretRef: 'oidc-client-secret'
            }
          ]
          probes: [
            {
              type: 'Readiness'
              httpGet: {
                path: '/api/ready'
                port: 3000
                scheme: 'HTTP'
              }
              initialDelaySeconds: 5
              periodSeconds: 10
            }
            {
              type: 'Liveness'
              httpGet: {
                path: '/api/health'
                port: 3000
                scheme: 'HTTP'
              }
              initialDelaySeconds: 20
              periodSeconds: 30
            }
          ]
        }
      ]
      scale: {
        minReplicas: minReplicas
        maxReplicas: maxReplicas
        rules: [
          {
            name: 'http-requests'
            http: {
              metadata: {
                concurrentRequests: '20'
              }
            }
          }
        ]
      }
    }
  }
}

output appUrl string = empty(managedCertificateName) ? 'https://${app.properties.configuration.ingress.fqdn}' : appOrigin
output ingressFqdn string = app.properties.configuration.ingress.fqdn
output customDomainVerificationId string = app.properties.customDomainVerificationId
output storageAccountName string = storage.name
output blobEndpoint string = storage.properties.primaryEndpoints.blob
