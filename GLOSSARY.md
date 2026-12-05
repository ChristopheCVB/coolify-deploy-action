# Coolify deployment

GitHub workflows use this action to deploy resources managed by Coolify.

## Language

**Deployment request**

A request for Coolify to deploy one or more resources. Coolify can accept the request before the resulting **deployments** finish.

**Deployment**

An individual attempt by Coolify to deploy a resource. Each deployment has its own outcome.

**Saved Git branch**

The branch configured as a Coolify application’s Git source. A deployment that follows the branch tip uses the commit the branch points to when Coolify resolves it.

**Commit pin**

A fixed commit SHA configured as a Coolify application’s Git source. The pin selects one revision even as the **saved Git branch** advances.
