import Link from "next/link";
import { A, C, Code, H2, List, Output, P, Table, type Section } from "./parts";

export const sections: Section[] = [
  { id: "is-it-a-leak", label: "Is it really a leak?" },
  { id: "find-the-endpoint", label: "Find the endpoint" },
  { id: "find-the-line", label: "Find the line" },
  { id: "tracing-cost", label: "What tracing costs" },
  { id: "one-line", label: "Do it in one line" },
  { id: "fix", label: "Fix it" },
  { id: "causes", label: "Usual causes" },
];

const LEAK = `from fastapi import FastAPI

app = FastAPI()
cache = {}  # never evicted: this is the leak

@app.get("/report/{user_id}")
def report(user_id: int, request_id: str):
    # request_id is different on every call, so every call adds an entry
    cache[(user_id, request_id)] = bytearray(200_000)
    return {"ok": True}

@app.get("/health")
def health():
    return {"ok": True}`;

const TRACE = `import tracemalloc
from fastapi import FastAPI

tracemalloc.start()
app = FastAPI()
baseline = None

@app.get("/debug/memory")
def memory():
    global baseline
    now = tracemalloc.take_snapshot()
    if baseline is None:
        baseline = now
        return {"baseline": "saved"}
    top = now.compare_to(baseline, "lineno")[:3]
    return [
        f"{s.traceback[0].filename.split('/')[-1]}:{s.traceback[0].lineno} "
        f"+{s.size_diff / 1e6:.1f} MB in {s.count_diff} blocks"
        for s in top
    ]`;

const FIX = `from functools import lru_cache

@lru_cache(maxsize=100)
def build_report(user_id: int, request_id: str) -> bytearray:
    return bytearray(200_000)

@app.get("/report/{user_id}")
def report(user_id: int, request_id: str):
    build_report(user_id, request_id)
    return {"ok": True}`;

export default function FastapiMemoryLeak() {
  return (
    <>
      <P>
        Watch the process&rsquo;s memory while you call one endpoint at a time. The endpoint whose memory climbs with every batch of calls and never comes back is the one that leaks. Then compare two <C>tracemalloc</C> snapshots, and Python tells you the line.
      </P>
      <P>Here is a small app that leaks on purpose. Every number below comes from running it on Python 3.13 with FastAPI 0.168 and Uvicorn 0.58, on Linux.</P>
      <Code label="main.py" code={LEAK} />

      <H2 id="is-it-a-leak">Is it really a leak?</H2>
      <P>
        Memory that rises after start-up is normal. Python imports modules lazily, fills caches and keeps freed memory around to use again. A leak looks different: it grows with every batch of the same requests, and it doesn&rsquo;t level off.
      </P>
      <P>
        So send the same request a few hundred times, write down the process&rsquo;s resident memory (RSS), and do it again. On Linux, <C>ps -o rss= -p PID</C> prints it in kilobytes.
      </P>
      <Table
        caption="Resident memory of the leaking app after each batch of requests"
        head={["After", "RSS", "What it means"]}
        rows={[
          ["Start", "51.5 MB", "Baseline"],
          ["500 calls to /health", "62.6 MB", "Warm-up"],
          ["500 calls to /report", "159.2 MB", "Up 97 MB"],
          ["500 more to /report", "255.0 MB", "Up another 96 MB: a leak"],
          ["Left idle", "255.5 MB", "It never comes back"],
        ]}
      />

      <H2 id="find-the-endpoint">Find the endpoint</H2>
      <P>
        Test one endpoint at a time, as in the table. <C>/health</C> warmed up and stopped. <C>/report</C> added the same amount for every 500 calls, about 0.19 MB each, which matches the 200,000 bytes it stores.
      </P>
      <P>If your traffic is mixed, group your access log by path first, then test the paths whose call count rises in step with memory.</P>

      <H2 id="find-the-line">Find the line</H2>
      <P>
        <C>tracemalloc</C> is in the standard library and remembers where each block of memory was allocated. Save one snapshot, send traffic, take a second one and compare them. A debug endpoint makes that easy:
      </P>
      <Code label="Add to main.py, on your machine or staging only" code={TRACE} />
      <P>
        Call <C>/debug/memory</C> once to save the baseline, send 300 requests to <C>/report</C>, and call it again:
      </P>
      <Output
        code={`main.py:11 +60.0 MB in 901 blocks
parse.py:823 +0.0 MB in 290 blocks
tracemalloc.py:558 +0.0 MB in 126 blocks`}
      />
      <P>
        Line 11 of my test file is the <C>cache[...] = bytearray(...)</C> line. 300 calls of 200,000 bytes is 60 MB, so this one line explains all of it. Run it with a single worker: with several, each has its own memory, and the two calls may reach different ones.
      </P>

      <H2 id="tracing-cost">What tracing costs</H2>
      <P>
        Tracing records every allocation, and that is slow. This is the median time for one request to an endpoint that returns a list of 500 small objects:
      </P>
      <Table
        caption="Median request time with tracemalloc off and on"
        head={["Setting", "Median request"]}
        rows={[
          ["Tracing off", "1.9 ms"],
          [<C key="1">tracemalloc.start()</C>, "16 ms"],
          [<C key="5">tracemalloc.start(5)</C>, "72 ms"],
          [<C key="10">tracemalloc.start(10)</C>, "95 ms"],
        ]}
      />
      <P>
        The number is how many stack frames it keeps for each allocation. One frame, the default, is enough to get the line. Ask for more only when you need to know who called it, and don&rsquo;t leave tracing on in production.
      </P>

      <H2 id="one-line">Do it in one line</H2>
      <P>
        I got tired of adding and removing that debug code, so I wrote <Link href="/shipyard/leakyspanner" className="link">LeakySpanner</Link>. It watches memory in the background, records what each endpoint adds, and prints a summary when the app stops.
      </P>
      <Code label="Terminal" code="pip install leakyspanner" />
      <Code
        label="main.py"
        code={`from fastapi import FastAPI
from leakyspanner import leakyspanner

app = FastAPI()
leakyspanner(app, level="deep", interval_seconds=2.0)`}
      />
      <P>On the same app and the same 1,500 requests, it reported:</P>
      <Output
        label="LeakySpanner"
        code={`!! MEMORY GROWTH ALERT: +98.5 MB above baseline (baseline=51.3 MB, current=149.8 MB)

GET /report/1  calls=1000  avg=+0.19MB  max=+0.82MB
GET /health    calls=500   avg=+0.00MB  max=+1.88MB`}
      />
      <P>
        The <C>mid</C> level is the default, and both <C>mid</C> and <C>deep</C> use <C>tracemalloc</C>, so they cost what it costs: about 63 ms and 84 ms extra per request in the test above. <C>level=&quot;basic&quot;</C> only tracks memory per endpoint and added about 0.2 ms.
      </P>

      <H2 id="fix">Fix it</H2>
      <P>A cache needs a limit. <C>lru_cache</C> keeps the 100 reports used most recently and drops the rest:</P>
      <Code label="main.py" code={FIX} />
      <P>
        With that change, memory was 64.6 MB after 100 calls and 64.8 MB after 2,000. It fills up to the limit and stays there, which is what a healthy cache looks like.
      </P>

      <H2 id="causes">Usual causes</H2>
      <List
        items={[
          <>A dictionary or list at module level that only ever grows, like the one above.</>,
          <>
            <C>lru_cache(maxsize=None)</C>, or <C>lru_cache</C> on a method, which keeps every object it was called on alive.
          </>,
          <>A new HTTP or database client for every request that is never closed. Create one at start-up and share it.</>,
          <>Background tasks that never finish and hold on to the request&rsquo;s data.</>,
          <>Objects stored for debugging, such as whole requests or responses kept in a list.</>,
        ]}
      />
      <P>
        If <C>tracemalloc</C> shows nothing but RSS still climbs, the memory is probably being allocated by a C extension or held by the system allocator, which it can&rsquo;t see. As a stopgap while you look, Uvicorn&rsquo;s <C>--limit-max-requests</C> stops a worker after a set number of requests, so your process manager can start a fresh one.
      </P>
      <P>
        Reference: <A href="https://docs.python.org/3/library/tracemalloc.html">tracemalloc in the Python docs</A>.
      </P>
    </>
  );
}
