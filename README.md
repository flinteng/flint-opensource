# flint

Flint shutdown on 2026-07-31

This is a version of the Flint code that was run at some point in time.

## Development

### Prequisites

If running on a newer Macbook, you need to install libraries used by the npm canvas package as described here: https://www.npmjs.com/package/canvas

```bash
$ brew install pkg-config cairo pango libpng jpeg giflib librsvg pixman
```

### Install dependencies

```bash
$ npm install
```

### Run postgres

```bash
$ docker compose up -d db
```

### Initialize the database schema

```bash
$ npm run db:init
```

When the `backend` runs for the first time, it will create a default user `admin` with password `admin`.

### Skip DB migrations

```bash
$ npm run migration:skip
```

### Configure the application

Create a `.env.local` file and fill in the following variables as needed:

```
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET
SLACK_CLIENT_ID
SLACK_CLIENT_SECRET
SLACK_REDIRECT_URI
OPENAI_API_KEY
GITHUB_CLIENT_SECRET
FLINT_INTERNAL_ORGANIZATION_TOKEN
SENDGRID_API_KEY
```

Before notification emails can be sent, you must create a Sendgrid API key and configure it in your `.env` file. Instructions to create a key can be found here: https://docs.sendgrid.com/ui/account-and-settings/api-keys

### Run redis

```bash
$ docker compose up -d redis
```

Redis is used for [bull](https://github.com/OptimalBits/bull), you can optionally run
bullboard to see details about queues.

```bash
$ docker compose up -d bullboard
```

### Build the React web application

```bash
$ npm run web
```

### Start the backend server:

```bash
$ npm run backend
```

### Load web application in your browser: http://localhost:8080

### Start bedrock:

```bash
$ npm run bedrock
```

## Running tests

In order to run the api tests locally you need to first create a testing database called `flint_testing` on your local postgres container.

Initialize your test database via:

```bash
$ npm run db:init:test
```

Next run the backend in "test mode" via:

```bash
$ npm run backend:testing
```

Once that's has started you can run the api tests via:

```bash
$ npm run backend:test
```

## Slack OAuth in development

Slack OAuth requires the use of a redirect url using https. Any way to achieve this should work, but a simple means that should work for most developers is to using ngrok to proxy to their local machine. Here are the steps:

1. Run `ngrok http 8080` to start an http proxy from a random ngrok server to your local machine.
2. Take the resulting url (e.g. https://cf54-216-58-125-197.ngrok-free.app) and append `/api/slack/oauth/callback` to create your redirect url: https://cf54-216-58-125-197.ngrok-free.app/api/slack/oauth/callback
3. Navigate to your slack application settings for "OAuth & Permissions" and add your redirect url
4. Set an environment variable `SLACK_REDIRECT_URL` to the url you just added to your Slack app's configuration
5. Restart the backend `npm run backend`
6. Impersonate an IT Admin user and navigate to https://cf54-216-58-125-197.ngrok-free.app/admin/slack
7. Install Slack!

> Tip: You can setup a [ngrok custom domain](https://ngrok.com/docs/guides/how-to-set-up-a-custom-domain/) that gets permanently listed as an OAuth callback url for your development slack app

## Github webhooks in development

1. Create an app for development purposes
2. Configure ngrok to expose your server externally
3. You will need to configure the following:
   a. Post installation setup url: http://localhost:8080/api/github/install/new
   b. Webhook active and url set to: https://ABC.ngrok-free.app/api/github/webhook
4. Permissions and events:
   a. `Pull requests` read-only access
   b. Subscribe to `Pull request` events
5. Ensure you're logged into your localhost Flint app as an admin on an orgazation you want to be associated with your github installation
6. Install your installation to `flinteng` from Github and it should redirect you to `/admin/github` on localhost and the installationId should now be associated with your organization

## E2E Tests

Install playwright:

```
$ npx playwright install chromium
```

Ensure either the development or e2e backend is running:

```bash
# Use flint database and NODE_ENV=DEVELOPMENT
$ npm run backend
# Use flint_testing database and NODE_ENV=PRODUCTION
$ npm run backend:e2e
```

Run tests:

```
$ npx playwright test
```

View test report:

```
$ npx playwright show-report
```
