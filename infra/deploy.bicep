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
    registryUsername: registryUsername
    registryPassword: registryPassword
  }
}

output appUrl string = foundation.outputs.appUrl
