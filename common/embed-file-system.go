package common

import (
	"embed"
	"io/fs"
	"net/http"
	"os"
	"path"

	"github.com/gin-contrib/static"
)

// Credit: https://github.com/gin-contrib/static/issues/19

type embedFileSystem struct {
	http.FileSystem
}

func (e *embedFileSystem) Exists(prefix string, path string) bool {
	_, err := e.Open(path)
	if err != nil {
		return false
	}
	return true
}

func (e *embedFileSystem) Open(name string) (http.File, error) {
	if name == "/" {
		// This will make sure the index page goes to NoRouter handler,
		// which will use the replaced index bytes with analytic codes.
		return nil, os.ErrNotExist
	}
	return e.FileSystem.Open(name)
}

func EmbedFolder(fsEmbed embed.FS, targetPath string) static.ServeFileSystem {
	efs, err := fs.Sub(fsEmbed, targetPath)
	if err != nil {
		panic(err)
	}
	return &embedFileSystem{
		FileSystem: http.FS(efs),
	}
}

// pageFileSystem serves a static site: a path exists when it names a file, or
// a directory holding an index.html. Other directories do not exist, so they
// are never listed.
type pageFileSystem struct {
	http.FileSystem
}

func (p *pageFileSystem) Exists(prefix string, urlPath string) bool {
	// http.FS rejects the trailing slash of a directory URL such as /pricing/.
	urlPath = path.Clean("/" + urlPath)
	f, err := p.Open(urlPath)
	if err != nil {
		return false
	}
	info, err := f.Stat()
	_ = f.Close()
	if err != nil {
		return false
	}
	if !info.IsDir() {
		return true
	}
	index, err := p.Open(path.Join(urlPath, "index.html"))
	if err != nil {
		return false
	}
	_ = index.Close()
	return true
}

// PageFolder serves fsys as a static site, root included.
func PageFolder(fsys fs.FS) static.ServeFileSystem {
	return &pageFileSystem{
		FileSystem: http.FS(fsys),
	}
}
