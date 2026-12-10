import { randomUUID } from 'crypto'; // To generate unique session IDs

// Active Sessions Storage (simulates an in-memory session store)
// Key: sessionId
// Value: { userId: #, username: string, expires: Number (timestamp) }
const activeSessions = {}; 

// Cookie Constants:
const SESSION_COOKIE_NAME = 'sessionId';
const SESSION_MAX_AGE = 24 * 60 * 60 * 1000; // 24 hours

export default { createSession, getSession, destroySession, isAuthenticated, SESSION_COOKIE_NAME, SESSION_MAX_AGE };

function createSession(user){

    // Create a random session id and a expiry time for the cookie
    const sessionId = randomUUID();
    const expiryTime = Date.now() + SESSION_MAX_AGE;

    // Add the session to the activeSessions data
    activeSessions[sessionId] = { userId: user.id, username: user.username, expires: expiryTime };

    return sessionId;

}

function getSession(sessionId){

    if (sessionId in activeSessions) {

        const sessionData = activeSessions[sessionId];

        // Check if the session has expired
        if (sessionData && sessionData.expires > Date.now()) {
            return sessionData;
        } else {
            // Expired session: drop it from the store
            delete activeSessions[sessionId];
        }
    }

    return null;
}

function destroySession(sessionId){

    if (sessionId in activeSessions)
        delete activeSessions[sessionId];

}

function isAuthenticated(sessionId) {

    return getSession(sessionId) !== null;   
}
