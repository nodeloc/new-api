package router

import (
	"embed"
	"io/fs"
	"net/http"
	"strings"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/controller"
	"github.com/QuantumNous/new-api/middleware"
	"github.com/gin-contrib/gzip"
	"github.com/gin-contrib/static"
	"github.com/gin-gonic/gin"
)

// WebAssets holds the embedded dashboard frontend assets and the public site
// pages served in front of the dashboard.
type WebAssets struct {
	BuildFS   embed.FS
	IndexPage []byte
	// SiteFS holds the public site; nil serves the dashboard alone.
	SiteFS fs.FS
}

// legacyAccountPages maps the first segment under /account/ of the former
// CocaAPI console to its dashboard page.
var legacyAccountPages = map[string]string{
	"login":      "/sign-in",
	"register":   "/sign-up",
	"keys":       "/keys",
	"usage":      "/usage-logs",
	"wallet":     "/wallet",
	"profile":    "/profile",
	"docs":       "/docs/",
	"playground": "/playground",
}

func SetWebRouter(router *gin.Engine, assets WebAssets, pluginDispatcher gin.HandlerFunc) {
	frontendFS := common.EmbedFolder(assets.BuildFS, "web/dist")
	compress := gzip.Gzip(gzip.DefaultCompression)
	staticFS := []static.ServeFileSystem{frontendFS}
	serveSite := func(c *gin.Context) {}
	var siteFS static.ServeFileSystem
	if assets.SiteFS != nil {
		siteFS = common.PageFolder(assets.SiteFS)
		staticFS = append(staticFS, siteFS)
		serveSite = middleware.ServeSiteFiles(siteFS)
	}

	webHandlers := []gin.HandlerFunc{
		pluginDispatcher,
		middleware.RouteTag("web"),
		func(c *gin.Context) {
			// ServeFrontendFiles sends build files already compressed.
			if !frontendFS.Exists("/", c.Request.URL.Path) {
				compress(c)
			}
		},
		middleware.AccessTokenAudit(),
		middleware.GlobalWebRateLimit(staticFS...),
		middleware.Cache(),
		serveSite,
		middleware.ServeFrontendFiles(frontendFS),
		func(c *gin.Context) {
			if strings.HasPrefix(c.Request.RequestURI, "/v1") || strings.HasPrefix(c.Request.RequestURI, "/api") || strings.HasPrefix(c.Request.RequestURI, "/assets") {
				controller.RelayNotFound(c)
				return
			}
			c.Header("Cache-Control", "no-cache")
			c.Data(http.StatusOK, "text/html; charset=utf-8", assets.IndexPage)
		},
	}
	router.NoRoute(webHandlers...)
	if siteFS == nil {
		return
	}

	// Each site directory page gets its own route: without one, gin answers
	// /pricing/ with a trailing-slash redirect to /pricing, because the
	// /:mode/mj relay routes make /pricing look like a route prefix.
	err := fs.WalkDir(assets.SiteFS, ".", func(name string, entry fs.DirEntry, err error) error {
		if err != nil || !entry.IsDir() || name == "." {
			return err
		}
		if siteFS.Exists("/", name) {
			router.GET("/"+name+"/", webHandlers...)
			router.HEAD("/"+name+"/", webHandlers...)
		}
		return nil
	})
	if err != nil {
		common.SysError(common.LogText("register site pages: %s", err.Error()))
	}
	router.GET("/account/*page", func(c *gin.Context) {
		section, _, _ := strings.Cut(strings.TrimPrefix(c.Param("page"), "/"), "/")
		target, ok := legacyAccountPages[section]
		if !ok {
			target = "/dashboard"
		}
		c.Redirect(http.StatusFound, target)
	})
	router.GET("/ui/*page", func(c *gin.Context) {
		c.Redirect(http.StatusFound, "/dashboard")
	})
}
