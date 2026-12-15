package middleware

import (
	"net/http"
	"strings"

	"github.com/gin-contrib/static"
	"github.com/gin-gonic/gin"
)

const sitePageContentSecurityPolicy = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"

// ServeSiteFiles serves the public site pages and their assets under /site/.
// Paths the site does not have fall through to the dashboard frontend.
func ServeSiteFiles(siteFS static.ServeFileSystem) gin.HandlerFunc {
	fileServer := http.FileServer(siteFS)
	return func(c *gin.Context) {
		urlPath := c.Request.URL.Path
		if !siteFS.Exists("/", urlPath) {
			return
		}
		c.Abort()
		header := c.Writer.Header()
		header.Set("X-Content-Type-Options", "nosniff")
		header.Set("Referrer-Policy", "strict-origin-when-cross-origin")
		if strings.HasPrefix(urlPath, "/site/") {
			header.Set("Cache-Control", "public, max-age=86400")
		} else {
			header.Set("Cache-Control", "no-cache")
			header.Set("Content-Security-Policy", sitePageContentSecurityPolicy)
		}
		fileServer.ServeHTTP(c.Writer, c.Request)
	}
}
