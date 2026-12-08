targetScope = 'subscription'

@description('Resource group for the OpenInnovation development deployment.')
param resourceGroupName string

@description('Azure region for the resource group and Container Apps resources.')
param location string

@description('Container App name, 2-32 lowercase letters, numbers, or hyphens.')
@minLength(2)
@maxLength(32)
param appName string

@description('Immutable GHCR image reference, including its sha256 digest.')
param image string

param appOrigin string
@description('Issued environment managed certificate name for appOrigin. Omit for the default Azure hostname.')
param managedCertificateName string = ''
param oidcClientId string
param oidcTenantId string = tenant().tenantId
param bootstrapAdminObjectId string

@secure()
@minLength(43)
param sessionSecret string

@secure()
param oidcClientSecret string

@description('Registry username for a private image. Leave empty for public images.')
param registryUsername string = ''

@secure()
@description('Registry pull token for a private image. Leave empty for public images.')
param registryPassword string = ''

resource resourceGroup 'Microsoft.Resources/resourceGroups@2022-09-01' = {
  name: resourceGroupName
  location: location
  tags: {
    application: 'OpenInnovation'
    environment: 'development'
  }
}

module foundation './main.bicep' = {
  name: '${appName}-foundation'
  scope: resourceGroup
  params: {
    location: location
    appName: appName
    image: image
    appOrigin: appOrigin
    managedCertificateName: managedCertificateName
    oidcClientId: oidcClientId
    oidcTenantId: oidcTenantId
    bootstrapAdminObjectId: bootstrapAdminObjectId
    sessionSecret: sessionSecret
    oidcClientSecret: oidcClientSecret
    registryUsername: registryUsername
    registryPassword: registryPassword
  }
}

output appUrl string = foundation.outputs.appUrl
output ingressFqdn string = foundation.outputs.ingressFqdn
output customDomainVerificationId string = foundation.outputs.customDomainVerificationId
output storageAccountName string = foundation.outputs.storageAccountName
