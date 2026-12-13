# Cloud

Cloud is a simple, self-hosted place to keep your files. Run it on a computer you control, open it in a web browser, and manage your files through a clean web interface.

## What you can do

- Create an account and sign in with a username and password.
- Upload files from your device.
- See your uploaded files in one list, with their names and sizes.
- Download a file whenever you need a copy.
- Delete files you no longer want stored on the server.
- Keep each account's file list and stored files associated with that account.

Cloud stores file contents on the computer running the server, rather than automatically sending them to a third-party cloud storage service. The server owner controls the computer, its storage, and who can reach Cloud over the network.

## Get started

Install the dependencies from the Cloud project directory:

```sh
npm install
```

Start Cloud:

```sh
node main.js
```

The app creates its required `data` directory automatically. Once the server starts, open [http://localhost:4000](http://localhost:4000), choose **Sign up** to create an account, and then sign in.

## Your files and account

Uploaded files are stored under `data/`, in a separate folder for each account. Account and file-list information is stored in SQLite database files in the project directory. Keep these files if you want to preserve accounts and uploaded files. Make backups separately; Cloud does not currently create backups or provide deleted-file recovery.

Each account has its own file list. Files with duplicate names in the same account are not accepted, so rename a new copy before uploading it. The current interface supports uploading, listing, downloading, and deleting files; it does not currently include folders, file sharing, previews, or a recycle bin.

## Network access

By default, open Cloud on the same computer using `http://localhost:4000`. Access from another device depends on how the server computer and your local network are configured. A local network address is different from a public internet address.

## Privacy and security

The server owner operates the machine and can access its stored files and server logs. Logs may include event times, network addresses, usernames, and file names. Use a unique password, sign out on shared devices, and do not upload sensitive files unless you trust the server owner and their setup.

This project is a basic self-hosted app. Review and harden its security before exposing it to the public internet or using it for important files.
