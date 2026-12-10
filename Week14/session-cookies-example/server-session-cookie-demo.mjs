'use strict';

import express from 'express';
import cookieParser from 'cookie-parser';
import hbs from 'hbs';
import path from 'path';
import url from 'url';
import session from './session.mjs';
import createAuthSessionMiddleware from './auth-middleware.mjs';

const PORT = 3001;

// Users database example in memory:
const USERS = [
	{id: 1, username: 'asilva', password: '123456'},
	{id: 2, username: 'isel', password: 'apw123'}
];
let nextUserId = USERS.length + 1; // To generate new user IDs

// Paths
const CURRENT_DIR = url.fileURLToPath(new URL('.', import.meta.url));
const PATH_PUBLIC = path.join(CURRENT_DIR, 'site', 'public');
const PATH_VIEWS = path.join(CURRENT_DIR, 'site', 'views');
const PATH_PARTIALS = path.join(PATH_VIEWS, 'partials');

// Express application
const app = express();

// Available in all views
app.locals.cssFile = 'styles.css';

// Static files (local CSS, images, JS ...)
app.use(express.static(PATH_PUBLIC));

// --- Handlebars (HBS) view engine --- //

// Set the views directory and the view engine to use
app.set('views', PATH_VIEWS);
app.set('view engine', 'hbs');

// Register the partials directory (header, nav, footer)
hbs.registerPartials(PATH_PARTIALS);

// --- Middleware Parsers --- //

// Body Parser to read form data
app.use(express.urlencoded({ extended: false }));

// Cookie Parser
app.use(cookieParser()); 

// --- Middleware to attach the user from the session cookie --- //

const sessionMiddleware = createAuthSessionMiddleware(session);

app.use(sessionMiddleware.attachSessionUser);

// --- Routes --- //

// Home route: displays authentication status
app.get('/', showHome);

// Route to send the Register form (GET)
app.get('/register', sendRegisterForm);

// Register Route (POST) and login automatically
app.post('/register', registerAndLogin);

// Route to send the Login form (GET)
app.get('/login', sendLoginForm);

// Login Route (POST)
app.post('/login', login);

// Logout Route (POST)
app.post('/logout', logout);

// Protected resource (requires authentication)
app.get('/dashboard', sessionMiddleware.authenticate, showDashboard);


app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
    console.log(`Current users (for testing only):`, USERS);
});


// --- Auxiliary Functions --- //

// Check if the provided password matches the user's credentials
function isValidCredentials(user, password) {

    // In a real application: compare with hashed password
    return user?.password === password;
}

// Create a session and send its cookie to the browser
function startSession(res, user) {

    const sessionId = session.createSession(user);

    res.cookie(session.SESSION_COOKIE_NAME, sessionId, {
        maxAge: session.SESSION_MAX_AGE,
        httpOnly: true
    });
}

// --- HTTP Handlers --- //

// Show the home page (public resource)
function showHome(req, res) {

    console.log("req.user:", req.user);

    // Verify if user is authenticated only to show
    // a personalized home.
    res.render('home', {
        title: 'Cookie Session Demo',
        subtitle: 'Home'
    });
}

// Show the user's dashboard (protected resource)
function showDashboard(req, res) {

    console.log("req.user:", req.user);
    // req.user was attached by the attachSessionUser middleware
    res.render('dashboard', {
        title: 'Cookie Session Demo | Dashboard',
        subtitle: 'Secret Dashboard'
    });
}

// Show the login form (public resource)
function sendLoginForm(req, res) {

    // If user is already authenticated, go home
    const sessionId = req.cookies[session.SESSION_COOKIE_NAME];
    if (session.isAuthenticated(sessionId)) {
        return res.redirect('/');
    }

    res.render('login', {
        title: 'Cookie Session Demo | Log in',
        subtitle: 'Log in'
    });
}

// Handle login form submission (public resource)
function login(req, res) {

    // Get the form body
    const { username, password } = req.body;

    // Search the user in the user database (in memory)
    const user = USERS.find(u => u.username === username);

    // Check credentials
    if (isValidCredentials(user, password)) {

        // Success: create the session and send its cookie to the browser
        startSession(res, user);

        res.redirect('/dashboard');

    } else {
        res.status(401).render('login', {
            title: 'Cookie Session Demo | Log in',
            subtitle: 'Log in',
            error: 'Invalid credentials. Try again.'
        });
    }
}

// Handle logout (protected resource)
function logout(req, res) {

    // Get the cookie session
    const sessionId = req.cookies[session.SESSION_COOKIE_NAME];

    // Destroy a session
    session.destroySession(sessionId);

    // Clear req.user in express
    req.user = undefined;

    // Clear the cookie in the browser
    res.clearCookie(session.SESSION_COOKIE_NAME);

    res.redirect('/');
}

// Show the register form (public resource)
function sendRegisterForm(req, res) {

    res.render('register', {
        title: 'Cookie Session Demo | Register',
        subtitle: 'Register'
    });
}

// Handle register form submission (public resource)
function registerAndLogin(req, res) {

    // Get username and password from the body form
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).render('register', {
            title: 'Cookie Session Demo | Register',
            subtitle: 'Register',
            error: 'Username and password are required.'
        });
    }

    // Check if username already exists
    if (USERS.some(u => u.username === username)) {
        return res.status(400).render('register', {
            title: 'Cookie Session Demo | Register',
            subtitle: 'Register',
            error: 'User already exists.'
        });
    }

    // Create a new user
    // In a real application: the password must be hashed for security reasons
    const newUser = {id: nextUserId++, username, password};
    USERS.push(newUser);

    // Create the session immediately after registration
    startSession(res, newUser);

    res.redirect('/dashboard');
}


