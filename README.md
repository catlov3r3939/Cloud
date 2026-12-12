# Cloud

Cloud is a small, self-hosted file storage web app built with Node.js and Express. Users can create an account, sign in, upload files, view their file names and sizes, download files, and delete them.

## Setup

Run this one-line command from the Cloud project directory to install the dependencies and create the required `data` directory:

```sh
npm install && mkdir -p data
```

If you are starting from another directory, change into the Cloud directory first, for example:

```sh
cd /path/to/Cloud && npm install && mkdir -p data
```

The `data` directory must be located directly inside the Cloud directory. The app creates a subdirectory there for each account and stores that user's uploaded files in it. Keep this directory in place if you want to retain uploaded files. SQLite database files are created in the project directory when the server runs.

## Run

Start the server from the Cloud directory:

```sh
node main.js
```

Then open [http://localhost:4000](http://localhost:4000) in a browser. Use the sign-up link to create an account, then sign in and upload files.

## How it works

- `main.js` runs the Express server on port 4000 and defines the sign-up, login, logout, upload, listing, download, and delete routes.
- Passport Local handles username and password sign-in. Express sessions keep a user signed in while the session is active.
- SQLite stores account records and each uploaded file's owner, name, and size. The uploaded file contents are stored under `data/<username>/`.
- The pages and browser-side file list code are in `items/`. The browser requests the server routes to upload, list, download, and delete files.

The current project is a basic development app. Review its authentication and upload handling before exposing it to the internet or using it for important files.
