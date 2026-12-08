targetScope = 'resourceGroup'

@description('Azure region for the app and its Container Apps environment.')
param location string = resourceGroup().location

@description('Globally unique Container App name, 2-32 lowercase letters, numbers, or hyphens.')
@minLength(2)
@maxLength(32)
param appName string

@description('Image reference in a registry accessible to Azure Container Apps.')
param image string

@description('Registry username for a private image. Leave empty for public images.')
param registryUsername string = ''

@secure()
@description('Registry pull token for a private image. For GHCR, use a read:packages token.')
param registryPassword string = ''

@description('Upper bound for app replicas to limit unexpected scale-out.')
@minValue(1)
@maxValue(5)
param maxReplicas int = 2

var environmentName = '${appName}-env'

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
  tags: {
    application: 'OpenInnovation'
    environment: 'development'
  }
  properties: {
    managedEnvironmentId: environment.id
    configuration: {
      activeRevisionsMode: 'Single'
      secrets: !empty(registryUsername) ? [
        {
          name: 'registry-password'
          value: registryPassword
        }
      ] : []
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
            cpu: json('0.25')
            memory: '0.5Gi'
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
          ]
          probes: [
            {
              type: 'Readiness'
              httpGet: {
                path: '/api/health'
                port: 3000
                scheme: 'HTTP'
              }
              initialDelaySeconds: 5
              periodSeconds: 10
            }
          ]
        }
      ]
      scale: {
        minReplicas: 0
        maxReplicas: maxReplicas
        rules: [
          {
            name: 'http-requests'
            http: {
              metadata: {
                concurrentRequests: '50'
              }
            }
          }
        ]
      }
    }
  }
}

output appUrl string = 'https://${app.properties.configuration.ingress.fqdn}'
