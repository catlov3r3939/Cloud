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

function logEvent(string, req) {
    const dateObject = new Date();

    console.log(`[${dateandtime.format(dateObject, 'MM/DD/YYYY')} ${dateandtime.format(dateObject, 'HH:mm:ss')}] (${req.ip}) - ${string}`);
}

dotenv.config();
const PORT = 4000;

console.log("CLOUD " + process.env.VERSION + "\n");

console.log("Password and username for Cloud server is:\nPassword: " + process.env.PASSWORD + "\nUsername: " + process.env.USERNAME + "\n\n");
console.log("Go to http://localhost:" + PORT + "/ to see your server.");

if (process.env.BUILD != "FullProduct") {
    console.log("NOTE: This app is not fully finished and might contain bugs. Please do not use for any professional reasons.");
}

const db = new sqlite('fileinfo.db');

db.exec(`
    CREATE TABLE IF NOT EXISTS files (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filename TEXT NOT NULL,
    filesize INTEGER NOT NULL
    )
`);

const insert = db.prepare('INSERT INTO files (filename, filesize) VALUES (?, ?)');

const remove = db.prepare(`DELETE FROM files WHERE filename = ?`);

const exists = db.prepare(`
    SELECT EXISTS (
        SELECT 1 FROM Files
        WHERE fileName = ?
    ) AS found
`);

const app = express();

function checkAuth(req) {
    if (req.user)
        return true;
    else 
        return false;
} 

passport.use(
    new LocalStrategy((username, password, done) => {
        if (username === process.env.USERNAME && password === process.env.PASSWORD)
                return done(null, { id: 1 });
        else {
            return done(null, false);
        }
    })
);

app.use(express.urlencoded({ extended: true }))

passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser((id, done) => {
    if (id === 1) return done(null, { id: 1 });
    done(null, false);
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
    }

    res.sendFile(path.join(__dirname, "items", "index.js"));
})

app.get("/login", function(req, res, next) {
    res.sendFile(path.join(__dirname, "items", "login.html"));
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

    if (!exists.get(req.params.filename).found)
    {
        res.sendStatus(404);
        return;
    }

    const readStream = createReadStream(path.join(__dirname, "data", req.params.filename));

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

    if (!exists.get(req.params.filename).found) {
        res.sendStatus(404);
        return;
    }

    remove.run(req.params.filename);
    fs.unlinkSync(path.join(__dirname, "data", req.params.filename));

    logEvent("FILE REMOVED: " + req.params.filename, req);

    res.sendStatus(200);
})

app.post("/login/password", passport.authenticate('local', {
    successRedirect: '/',
    failureRedirect: '/login'
}));

app.get("/getlist", (req, res, next) => {
    const files = db.prepare('SELECT * FROM files').all();
    const json = JSON.stringify(files);

    res.setHeader("Content-Type", "application/json");
    res.send(json);
});

app.post("/upload", async function(req, res, next) {
    const fileName = req.get("X-FileName");
    if (exists.get(fileName).found)
    {
        res.sendStatus(409);
        return;
    }

    await pipeline(req, fs.createWriteStream(path.join(__dirname, 'data', fileName), { flags: 'wx' }));

    const stats = fs.statSync(path.join(__dirname, "data", fileName)); // Get stats of file that was written.
    insert.run(fileName, stats.size); // Add file to database (in the files Table)

    logEvent("NEW FILE UPLOADED: " + fileName, req);

    res.sendStatus(200);
})

app.listen(PORT, function(err) {
    if (err) console.log("ERROR!");
});
