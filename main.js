const express = require("express");
const session = require("express-session");
const cookieParser = require("cookie-parser");
const passport = require("passport");
const LocalStrategy = require("passport-local").Strategy;
const path = require('path');
const fs = require('fs');
const { pipeline } = require('stream/promises');
const { createReadStream } = require('fs');
const sqlite = require('better-sqlite3');
const dotenv = require('dotenv');
const dateandtime = require('date-and-time');
const bcrypt = require('bcrypt');
const check = require('./lib/check.js')

check.createEssentials

function logEvent(string, req) {
    const dateObject = new Date();

    console.log(`[${dateandtime.format(dateObject, 'MM/DD/YYYY')} ${dateandtime.format(dateObject, 'HH:mm:ss')}] (${req.ip}) - ${string}`);
}

function hashedPassword(password) {
    const saltRounds = 11;

    const salt = bcrypt.genSaltSync(saltRounds);
    return bcrypt.hashSync(password, salt);
}

function getDirectorySize(pathLoc) {
    let totalSize = 0;

    fs.readdir(pathLoc, function(err, files) {
        files.forEach(function(file) {
            var stats = fs.statSync(path.join(pathLoc, file));

            totalSize += stats.size;
        })
    });

    return totalSize;
}

dotenv.config();

console.log("CLOUD " + process.env.VERSION + "\n");

console.log("Password and username for Cloud server is:\nPassword: " + process.env.PASSWORD + "\nUsername: " + process.env.USERNAME + "\n\n");
console.log("Go to http://localhost:" + process.env.PORT + "/ to see your server.");

if (process.env.BUILD != "FullProduct") {
    console.log("NOTE: This app is not fully finished and might contain bugs. Please do not use for any professional reasons.");
}

const db = new sqlite('fileinfo.db');

db.exec(`
    CREATE TABLE IF NOT EXISTS files (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER NOT NULL,
    filename TEXT NOT NULL,
    filesize INTEGER NOT NULL
    )
`);

db.exec(`
    CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL,
    hash TEXT NOT NULL
    )
`);

const insert = db.prepare(`INSERT INTO files (userId, filename, filesize) VALUES (?, ?, ?)`);

const remove = db.prepare(`DELETE FROM files WHERE filename = ? AND userId = ?`);

const signUp = db.prepare(`INSERT INTO users (username, hash) VALUES (?, ?)`);

const exists = db.prepare(`
    SELECT EXISTS (
        SELECT 1 FROM Files
        WHERE fileName = ? AND userId = ?
    ) AS found
`);

const userFound = db.prepare(`
    SELECT EXISTS (
        SELECT 1 FROM users
        WHERE username = ?
    ) AS found
`);

const signIn = db.prepare(`
    SELECT * FROM users
    WHERE username = ?
`);

const getUserById = db.prepare(`
    SELECT * FROM users
    WHERE id = ?
`);

const getUserByUserName = db.prepare(`
    SELECT * FROM users
    WHERE username = ?
`);

const app = express();

function removeUser(username) {
    if (userFound.get(username).found) {
        const removeUser = db.prepare(`
            DELETE FROM users
            WHERE username = ?
        `)

        const removeFiles = db.prepare(`
            DELETE FROM files
            WHERE userId = ?
        `);

        removeFiles.run(getUserByUserName.get(username).id);
        removeUser.run(username);
        fs.rmSync(path.join(__dirname, 'data', username), { recursive: true, force: true });
    }
}

function changePassword(username, password) {
    if (userFound.get(username).found) {
        const editUser = db.prepare(`
            UPDATE users
            SET hash = ?
            WHERE id = ?
        `);

        editUser.run(hashedPassword(password), getUserByUserName.get(username).id);
    }
}

function checkAuth(req) {
    if (req.user)
        return true;
    else 
        return false;
} 

function userFolderManage(username) {
    const loc = path.join(__dirname, 'data', username);

    if (!fs.existsSync(loc)) {
        fs.mkdirSync(loc);
    }

    return loc;
}

function deleteUserFiles(username, id) {
    const pathDir = userFolderManage(username);

    fs.readdirSync(pathDir).forEach((file) => {
        const fullPath = path.join(pathDir, file);
        fs.unlinkSync(fullPath);
        remove.run(file, id);
    });
}

passport.use(
    new LocalStrategy((username, password, done) => {
        const user = signIn.get(username);

        if (!user || !bcrypt.compareSync(password, user.hash)) {
            return done(null, false);
        } else {
            return done(null, { id: user.id} );
        }
    })
);

app.use(express.urlencoded({ extended: true }))

passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser((id, done) => {
    const user = db.prepare('SELECT id FROM users WHERE id = ?').get(id);
    if (!user) return done(null, false);
    done(null, { id: user.id });
});

app.use(
    session({
        secret: crypto.randomUUID(),
        resave: false,
        saveUninitialized: true,
        cookie: {
            maxAge: 1000 * 60 * 5,
        },
    })
);

app.use(passport.initialize());
app.use(passport.session());

app.get("favicon.ico", (req, res, next) => {
    logEvent("Gotten favicon.ico.", req);
    res.setHeader('Content-Type', 'image/x-icon');
    res.sendFile(path.join(__dirname, "items", "cloud-icon.ico"));
})

app.get("/", (req, res) => {
    if (!checkAuth(req)) {
        logEvent("User redirected to login page.", req);
        res.redirect("/login");
        return;
    }

    res.sendFile(path.join(__dirname, "items", "index.html"));
});

app.get("/indexscript", (req, res, next) => {
    if (!checkAuth(req)) {
        res.redirect("/login");
        return;
    }

    res.sendFile(path.join(__dirname, "items", "index.js"));
})

app.get("/login", function(req, res, next) {
    res.sendFile(path.join(__dirname, "items", "login.html"));
});

app.get("/signup", function(req, res) {
    res.sendFile(path.join(__dirname, "items", "signup.html"));
});

app.get("/default", function(req, res, next) {
    res.sendFile(path.join(__dirname, "items", "default.css"));
});

app.get("/error", function(req, res, next) {
    res.sendFile(path.join(__dirname, 'items', 'error.html'));
});

app.get("/download/:filename", async (req, res, next) => {
    if (!checkAuth(req)) {
        res.redirect("/login");
        return;
    }

    if (!exists.get(req.params.filename, req.user.id).found)
    {
        res.sendStatus(404);
        return;
    }

    const userFolder = userFolderManage(getUserById.get(req.user.id).username);

    const readStream = createReadStream(path.join(userFolder, req.params.filename));

    res.setHeader("Content-Type", "application/octet-stream");
    res.setHeader("Content-Disposition", "attachment; filename=" + req.params.filename);
    await pipeline(readStream, res);

    logEvent("FILE DOWNLOAD: " + req.params.filename + " --> " + req.ip, req);
})

app.get("/remove/:filename", function(req, res, next) {
    if (!checkAuth(req)) {
        res.redirect('/login');
        return;
    }

    if (!exists.get(req.params.filename, req.user.id).found) {
        res.sendStatus(404);
        return;
    }

    remove.run(req.params.filename, req.user.id);

    const userFolder = userFolderManage(getUserById.get(req.user.id).username);
    fs.unlinkSync(path.join(userFolder, req.params.filename));

    logEvent("FILE REMOVED: " + req.params.filename, req);

    res.sendStatus(200);
})

app.post("/login/password", passport.authenticate('local', {
    successRedirect: '/',
    failureRedirect: '/login'
}));

app.get('/whoami', (req, res, next) => {
    if (!checkAuth(req)) {
        res.redirect('/login');
        return;
    }

    user = db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.user.id);

    var obj = new Object();
    obj.username = user.username;
    obj.id = req.user.id;

    res.send(JSON.stringify(obj));
})

app.get("/getlist/:userId", (req, res, next) => {
    if (!checkAuth(req) || req.user.id != req.params.userId) {
        res.redirect('/login');
        return;
    }

    const files = db.prepare('SELECT * FROM files WHERE userId = ?').all(req.params.userId);
    const json = JSON.stringify(files);

    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "private, no-store, max-age=0");
    res.send(json);
});

app.post("/signup/post", (req,res) => {
    if (userFound.get(req.body.username).found) {
        res.sendStatus(409);
        return;
    }

    signUp.run(req.body.username, hashedPassword(req.body.password));
    userFolderManage(req.body.username);

    logEvent("USER ADDED: " + req.body.username, req);
    res.redirect('/login');

    return;
})

app.post('/logout', (req, res, next) => {
    req.logout(function(err) {
        if (err) { return next(err); }
        res.redirect('/login');
    });
});

app.post("/upload", async function(req, res, next) {
    if (!checkAuth(req)) {
        res.redirect('/login');
        return;
    }

    const fileName = req.get("X-FileName");
    const fileSize = req.get("X-FileSize");

    if (exists.get(fileName, req.user.id).found)
    {
        res.sendStatus(409);
        return;
    }

    const userFolder = userFolderManage(getUserById.get(req.user.id).username);

    if (getDirectorySize(userFolder) + parseInt(fileSize) >= process.env.LIMIT) {
        res.sendStatus(413);
        return;
    }

    await pipeline(req, fs.createWriteStream(path.join(userFolder, fileName), { flags: 'wx' }));

    const stats = fs.statSync(path.join(userFolder, fileName)); // Get stats of file that was written.
    insert.run(req.user.id, fileName, stats.size); // Add file to database (in the files Table)

    logEvent("NEW FILE UPLOADED: " + fileName, req);

    res.sendStatus(200);
});

app.get('/help', (req, res, next) => {
    res.sendFile(path.join(__dirname, 'items', 'help.html'));
});

app.get('/errorjs', (req, res, next) => {
    res.sendFile(path.join(__dirname, 'items', 'error.js'));
});

app.get('/account/:userId', (req, res, next) => {
    if (!checkAuth(req) || req.params.userId != req.user.id) {
        res.redirect('/login');
        return;
    }

    res.setHeader("Cache-Control", "private, no-store, max-age=0");
    res.sendFile(path.join(__dirname, 'items', 'account.html'));
});

app.get('/accountjs', (req, res, next) => {
    if (!checkAuth(req)) {
        res.redirect('/login');
    }

    res.setHeader("Cache-Control", "private, no-store, max-age=0");
    res.sendFile(path.join(__dirname, 'items', 'account.js'));
});

app.post('/settings/api/:type', (req, res, next) => {
    if (!checkAuth(req)) {
        res.redirect('/login');
    }

    if (decodeURI(req.params.type) == "Delete Account") {
        removeUser(getUserById.get(req.user.id).username);
    }

    if (decodeURI(req.params.type) == "Change Password") {
        changePassword(getUserById.get(req.user.id).username, req.body.passwordString);
    }

    if (decodeURI(req.params.type) == "Delete All Files") {
        deleteUserFiles(getUserById.get(req.user.id).username, req.user.id)
    }

    res.redirect('/');
})

app.listen(process.env.PORT, function(err) {
    if (err) console.log("ERROR!");
});
