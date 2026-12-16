# Digitale Identiteit - IRMA Demo site

This project provides the source code of the Amsterdam IRMA demo website.
It consists of a React frontend and NodeJS backend which is in charge of communicating with an IRMA server.
A locally running IRMA server can be started with Docker Compose.

## Configure

Make sure to configure the backend properly. By default it is configured to connect to the an IRMA server running on localhost:8080. To be able to connect you will need to create a public/private keypair.

```sh
mkdir -p .secrets
pushd .secrets
openssl genrsa -out private.key 4096
openssl rsa -in private.key -pubout -out public.crt
popd
```

Set `SESSION_KEY` on deployed environments: the secret that signs the session, result-binding and CSRF cookies. Use a long random value (`openssl rand -base64 32`) and give every instance the same one. Without it the backend signs with a random key that it generates on each start and logs a warning, so cookies stop working after a restart and are not valid on another instance.

### Live voting (demo 7)

Demo 7 (`/stemmen`) keeps its polls and votes in the memory of the backend. It needs a single instance of the backend, and a restart ends all polls.

The requestor needs permission on the IRMA server to issue `irma-demo.stemmen.stempas`. An IRMA server in production mode lets a requestor issue nothing unless `issue_perms` says so.

Set `PUBLIC_URL` to the public address of the site (for example `https://demo.example`) to have the IRMA server report finished sessions to the backend. A vote then counts as soon as it is signed, also when the voter does not return from the Yivi app to the browser. Without `PUBLIC_URL` a vote counts once the voter is back on the page. The IRMA server must be able to reach the address, and it only accepts such sessions when it signs its reports (a JWT private key is installed) or when `allow_unsigned_callbacks` is set. The IRMA server of `docker-compose.yml` does neither, so leave `PUBLIC_URL` unset there.

## Install npm packages

```sh
pushd client; npm install; popd
pushd server; npm install; popd
```

## Run with docker-compose

To simply run the demo website and an IRMA server, run:

```sh
IRMA_PRIVATE_KEY=$(cat .secrets/private.key) docker-compose up
```

To enable communication with the Yivi app, please specify the `IRMA_SERVER_URL`.

```sh
IRMA_SERVER_URL=http://[your_local_ip]:8080 IRMA_PRIVATE_KEY=$(cat .secrets/private.key) docker-compose up
```
