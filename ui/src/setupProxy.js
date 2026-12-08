const { createProxyMiddleware } = require('http-proxy-middleware')

module.exports = function (app) {
    app.use(
        '/api/v1',
        createProxyMiddleware({
            // TODO CXBOX-1482 TEMP: local port 18080, return 8080 before merge
            target: 'http://localhost:18080'
        })
    )
}
