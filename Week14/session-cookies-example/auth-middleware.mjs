export default function createAuthMiddleware(session){

    if (!session) {
        throw new Error('Session module is required to create auth middleware.');
    }

    return { attachSessionUser, authenticate };

    // Attach the session user to req.user and to the views (res.locals.user)
    function attachSessionUser(req, res, next) {

        const sessionId = req.cookies[session.SESSION_COOKIE_NAME];
        const sessionData = session.getSession(sessionId);

        if (sessionData) {
            req.user = { id: sessionData.userId, username: sessionData.username };
            res.locals.user = req.user;
        } else if (sessionId) {
            // Invalid or expired session: clear the stale cookie
            res.clearCookie(session.SESSION_COOKIE_NAME);
        }

        next();
    }

    // Authentication middleware (for protected routes)
    function authenticate(req, res, next) {

        const sessionId = req.cookies[session.SESSION_COOKIE_NAME];

        if (session.isAuthenticated(sessionId)) {
            return next();
        }

        res.clearCookie(session.SESSION_COOKIE_NAME);

        res.status(401).render('error', {
            title: 'Cookie Session Demo | Unauthorized',
            subtitle: 'Unauthorized',
            message: 'Unauthorized access. Please log in.',
            action: { path: '/login', label: 'Log in' }
        });
    }
}