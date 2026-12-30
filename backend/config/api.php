<?php

return [

    /*
    | Version segment used in the URL prefix (/api/{version}) and reported by
    | the health endpoint.
    */
    'version' => env('API_VERSION', 'v1'),

    /*
    | Requests per minute allowed per authenticated user, or per IP address
    | for guests. Applied to every route in routes/api.php.
    */
    'rate_limit' => (int) env('API_RATE_LIMIT', 120),

    /*
    | Base URL of the React frontend (used for links in emails, redirects).
    */
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:5173'),

];
