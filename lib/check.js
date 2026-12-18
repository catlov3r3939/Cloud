const fs = require('node:fs');

function createFile(path) {
    closeSync(openSync(path, 'w'));
}

function createEssentials() {
    if (!fs.existsSync(path.join(__dirname, 'data'))) {
        fs.mkdirSync(path.join(__dirname, 'data'));
    }

    if (!fs.existsSync(path.join(__dirname, 'fileinfo.db'))) {
        createFile(path.join(__dirname, 'fileinfo.db'));
    }

    if (!fs.existsSync(path.join(__dirname, '.env'))) {
        createFile(path.join(__dirname, '.env'));

        console.log("Sorry, but we cannot run Cloud without an .env. We have created one for you.");
        console.log("Go to our Github Repo to get the default .env to run this process.");

        process.exit(1);
    }
}

module.exports = { createEssentials };