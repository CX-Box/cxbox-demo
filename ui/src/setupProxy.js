const { createProxyMiddleware } = require('http-proxy-middleware')
const devDefaults = require('./devDefaults.json')

module.exports = function (app) {
    const target = process.env.REACT_APP_CXBOX_PROXY_TARGET || devDefaults.proxyTarget
    app.use('/api/v1', createProxyMiddleware({ target }))
}
