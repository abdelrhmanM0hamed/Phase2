# Phase 3 - Package Tracking on OpenShift

Deploys the package-tracking app (Angular frontend, Node.js auth + order services, MongoDB) on Red Hat OpenShift and exposes it through a public Route.

## Required tools
- A Red Hat OpenShift cluster (tested on the free Red Hat Developer Sandbox)
- The `oc` command-line client, logged in to the cluster
- Only if you want to rebuild the images: Podman and a Docker Hub account

## Architecture
Route (https) -> Service `frontend` -> nginx pod (Angular files + /api proxy) -> Service `backend` (5001 auth, 5002 orders) -> backend pod -> Service `db` (27017) -> MongoDB pod -> PVC `db-data`

## Files
| File | Objects |
|---|---|
| db.yaml | PersistentVolumeClaim, Deployment, Service |
| backend.yaml | Deployment, Service |
| frontend.yaml | Deployment, Service |
| route.yaml | Route |

Images (public on Docker Hub, user abdelrhmanmohamed2005): `pt-database:1.0`, `pt-backend:2.1`, `pt-frontend:2.0`.

## How to run
1. Log in (copy the command from the web console: user menu > Copy login command):

       oc login --token=<token> --server=<server-url>

2. Create the secret (passwords are generated here and never stored in Git):

       oc create secret generic app-secrets \
         --from-literal=mongo_root_password=$(openssl rand -hex 16) \
         --from-literal=jwt_secret=$(openssl rand -hex 32)

3. Deploy, in this order:

       oc apply -f openshift/db.yaml
       oc apply -f openshift/backend.yaml
       oc apply -f openshift/frontend.yaml
       oc apply -f openshift/route.yaml

4. Wait until all pods are `1/1 Running`:

       oc get pods

5. Create the starter users (admin and two couriers), once:

       oc exec deploy/backend -- sh -c 'MONGODB_URI="mongodb://admin:$(cat /etc/app-secrets/mongo_root_password)@db:27017/auth_db?authSource=admin" node /app/auth-service/seed.js'

6. Get the public URL and open it in a browser:

       oc get route frontend

## Clean up

    oc delete -f openshift/
    oc delete secret app-secrets

## Bonus 1: Source-to-Image (S2I)
Deploys the auth service straight from the Git repository (no Containerfile), using the Node.js builder image.

    DBPW=$(oc get secret app-secrets -o jsonpath='{.data.mongo_root_password}' | base64 -d)
    JWT=$(oc get secret app-secrets -o jsonpath='{.data.jwt_secret}' | base64 -d)
    oc create secret generic auth-s2i-env \
      --from-literal=MONGODB_URI="mongodb://admin:${DBPW}@db:27017/auth_s2i_db?authSource=admin" \
      --from-literal=JWT_SECRET="$JWT" \
      --from-literal=PORT=8080
    oc new-app nodejs~https://github.com/abdelrhmanM0hamed/Phase2.git --context-dir=backend/auth-service --name=auth-s2i
    oc logs -f buildconfig/auth-s2i
    oc set env deployment/auth-s2i --from=secret/auth-s2i-env
    oc expose service auth-s2i

## Bonus 2: OpenShift Pipeline (Tekton)
`pipeline.yaml` has two tasks: `build` (`oc start-build auth-s2i --follow`) and `deploy` (`oc rollout status`). Run it with:

    oc apply -f openshift/pipeline.yaml
    oc create -f openshift/pipelinerun.yaml
    oc get pipelinerun
