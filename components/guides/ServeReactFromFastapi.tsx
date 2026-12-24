import Link from "next/link";
import { A, C, Code, H2, List, P, Table, type Section } from "./parts";

export const sections: Section[] = [
  { id: "build", label: "Build the React app" },
  { id: "built-in", label: "FastAPI 0.138 and later" },
  { id: "older", label: "Older versions" },
  { id: "check", label: "Check it works" },
  { id: "development", label: "During development" },
  { id: "one-command", label: "Both servers, one command" },
  { id: "when-not-to", label: "When not to do this" },
];

const NEW = `from fastapi import FastAPI

app = FastAPI()

@app.get("/api/users")
def users():
    return ["Alice", "Bob"]

app.frontend("/", directory="dist", fallback="index.html")`;

const OLD = `from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

DIST = Path("dist").resolve()
app = FastAPI()

@app.get("/api/users")
def users():
    return ["Alice", "Bob"]

app.mount("/assets", StaticFiles(directory=DIST / "assets"), name="assets")

# Keep this route last: it answers everything the routes above didn't
@app.get("/{path:path}", include_in_schema=False)
def spa(path: str):
    if path.startswith("api/"):
        raise HTTPException(404)
    file = (DIST / path).resolve()
    if path and file.is_file() and file.is_relative_to(DIST):
        return FileResponse(file)
    return FileResponse(DIST / "index.html")`;

const VITE = `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { '/api': 'http://127.0.0.1:8000' },
  },
})`;

export default function ServeReactFromFastapi() {
  return (
    <>
      <P>
        Build the React app, then let FastAPI serve the files. From FastAPI 0.138 that is one line: <C>app.frontend(&quot;/&quot;, directory=&quot;dist&quot;, fallback=&quot;index.html&quot;)</C>. On an older version you need a static mount and a catch-all route, shown below.
      </P>
      <P>
        You end up with one server, one address and no CORS setup. Both versions below were tested with the same requests on FastAPI 0.168.
      </P>

      <H2 id="build">Build the React app</H2>
      <P>
        With Vite, <C>npm run build</C> writes an <C>index.html</C> and an <C>assets</C> folder into <C>dist</C>. Put <C>dist</C> next to your <C>main.py</C>, or change the path in the code. Start every API route with <C>/api</C>, so a page and an endpoint can never fight over the same address.
      </P>

      <H2 id="built-in">FastAPI 0.138 and later</H2>
      <Code label="main.py" code={NEW} />
      <P>
        Your API routes are matched first, whatever order you write them in. <C>fallback=&quot;index.html&quot;</C> is what makes React Router work: when someone opens or refreshes <C>/dashboard/settings</C>, there is no such file, so FastAPI sends <C>index.html</C> and React draws the page.
      </P>
      <P>
        To see which version you have, run <C>pip show fastapi</C>. All the options are in the <A href="https://fastapi.tiangolo.com/tutorial/frontend/">FastAPI docs</A>.
      </P>

      <H2 id="older">Older versions</H2>
      <Code label="main.py" code={OLD} />
      <P>Three details here are easy to get wrong:</P>
      <List
        items={[
          <>
            <strong>The catch-all goes last.</strong> FastAPI tries these routes in order, so anything below it would never run.
          </>,
          <>
            <strong>Unknown API paths return a 404.</strong> Without that check, a typo in an API address returns your home page with status 200, and the browser fails with a confusing JSON error.
          </>,
          <>
            <strong>
              The <C>is_relative_to</C> check.
            </strong>{" "}
            It stops a request such as <C>/..%2f..%2fmain.py</C> from reading files outside <C>dist</C>.
          </>,
        ]}
      />

      <H2 id="check">Check it works</H2>
      <P>Ask for one of each kind of address. This is what both versions returned:</P>
      <Table
        caption="Responses from both versions"
        head={["Request", "Response"]}
        rows={[
          [<C key="a">/</C>, "The React app"],
          [<C key="b">/dashboard/settings</C>, "The React app, so a refresh works"],
          [<C key="c">/assets/app.js</C>, "The script"],
          [<C key="d">/assets/missing.js</C>, "404"],
          [<C key="e">/api/users</C>, "JSON"],
          [<C key="f">/..%2f..%2fmain.py</C>, "The React app, not the file"],
        ]}
      />
      <P>
        One difference: when a browser opens an API address that doesn&rsquo;t exist, such as <C>/api/nope</C>, the older code answers 404, while <C>app.frontend()</C> sent the React app with status 200. If that matters to you, add a catch-all under <C>/api</C> that raises a 404.
      </P>

      <H2 id="development">During development</H2>
      <P>
        You don&rsquo;t want to rebuild after every change. Run Vite and FastAPI side by side, and have Vite pass <C>/api</C> requests to Python. Your React code calls <C>/api/users</C> in both cases, so nothing changes when you deploy.
      </P>
      <Code label="vite.config.js" code={VITE} />
      <Code label="Two terminals" code={`uvicorn main:app --reload
npm run dev`} />

      <H2 id="one-command">Both servers, one command</H2>
      <P>
        <Link href="/shipyard/fastreact" className="link">FastReact</Link>, a library I wrote, replaces those two terminals with one. It creates the React app with the proxy already set, and starts both servers together:
      </P>
      <Code label="Terminal" code={`pip install fastreact
fastreact create frontend
fastreact dev main:app --reload`} />
      <P>
        Open <C>http://localhost:5173</C>. Requests to your FastAPI routes go through to Python, and edits to either side reload on their own. For serving the finished build, <C>app.frontend()</C> above is all you need.
      </P>

      <H2 id="when-not-to">When not to do this</H2>
      <P>
        Serving both from Python suits internal tools, dashboards and small products. If search engines need to read your pages, the empty <C>index.html</C> that a React app starts with is a weak spot, and a framework that renders on the server, such as Next.js, fits better. If you have visitors all over the world, put the static files on a CDN and keep FastAPI for the API.
      </P>
    </>
  );
}
