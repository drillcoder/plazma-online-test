// Вставляет HTML начального состояния в dist/index.html, чтобы страницу
// можно было прочитать и до загрузки JavaScript, и вовсе без него.
import { readFile, rm, writeFile } from 'node:fs/promises'

const page = new URL('../dist/index.html', import.meta.url)
const serverBuild = new URL('../dist-ssr/', import.meta.url)

const { render } = await import(new URL('entry-server.js', serverBuild))
const template = await readFile(page, 'utf8')
const placeholder = '<div id="root"></div>'
if (!template.includes(placeholder)) throw new Error('В dist/index.html нет пустого #root')

// Для ссылок с ?state= прячем начальное состояние, чтобы оно не мелькало до запуска приложения.
const script = `<script>if (location.search) document.getElementById('root').hidden = true</script>`
const html = template.replace(placeholder, () => `<div id="root">${render()}</div>${script}`)

await writeFile(page, html)
await rm(serverBuild, { recursive: true })
