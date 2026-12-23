import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Plus,
  ArrowLeft,
  ArrowUpRight,
  Trash2,
  Pencil,
  Search,
  FolderOpen,
} from "lucide-react";
import "./style.css";

const money = (n) => "PKR " + n.toLocaleString("en-US");
const date = (d) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
async function api(path = "", method = "GET", body) {
  const response = await fetch("/api/projects" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error);
  return result;
}
function App() {
  const [list, setList] = useState([]),
    [view, setView] = useState("list"),
    [item, setItem] = useState(null);
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("All"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const rows = list.filter(
    (p) =>
      (filter === "All" || p.status === filter) &&
      (p.title + " " + p.skills)
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  function go(page, p = null, message = "") {
    setItem(p);
    setView(page);
    setNotice(message);
    setError("");
    window.scrollTo(0, 0);
  }
  async function run(fn) {
    setBusy(true);
    setNotice("");
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  function home(message = "") {
    run(async () => {
      setList(await api());
      setFilter("All");
      setQuery("");
      go("list", null, message);
    });
  }
  useEffect(() => {
    home();
  }, []);
  function save(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    data.budget = Number(data.budget);
    run(async () => {
      const p = await api(item ? "/" + item.id : "", item ? "PUT" : "POST", {
        ...data,
        status: item?.status || "Open",
      });
      go("detail", p, item ? "Changes saved." : "Project posted.");
    });
  }
  const listing = view === "list",
    form = view === "form",
    closed = item?.status === "Closed";
  const heading = listing
    ? "My projects"
    : form
      ? item
        ? "Edit project"
        : "Post a project"
      : item.title;
  return (
    <>
      <header>
        <nav>
          <button className="brand" onClick={() => home()} disabled={busy}>
            <b>fm</b>Freelance Mini
            <br />
            Marketplace
          </button>
          <strong>Projects</strong>
          <span>Client workspace</span>
          <b>AR</b>
        </nav>
      </header>
      <main>
        <button className="back" disabled={busy} onClick={() => home()}>
          {!listing && <ArrowLeft />}WORKSPACE　/　PROJECTS
        </button>
        <h1>{heading}</h1>
        <p>
          {listing
            ? "Manage your listings, budgets and deadlines."
            : form
              ? "Describe the work and set a fixed budget."
              : "Project details  •  " + item.status}
        </p>
        <div role="status">{busy ? "Working…" : notice}</div>
        {error && <p role="alert">{error}</p>}
        <div className="layout">
          <section>
            {listing ? (
              <>
                <div className="tools">
                  <label className="search">
                    <Search size={19} />
                    <input
                      type="search"
                      aria-label="Search projects"
                      placeholder="Search title or skill"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </label>
                  <select
                    aria-label="Listing status"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    {["All", "Open", "Closed"].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={() => go("form")}
                  >
                    <Plus />
                    Post project
                  </button>
                </div>
                {rows.map((p) => (
                  <button
                    disabled={busy}
                    className="row"
                    key={p.id}
                    onClick={() =>
                      run(async () => go("detail", await api("/" + p.id)))
                    }
                  >
                    <div>
                      <strong>{p.title}</strong>
                      <small>
                        {money(p.budget)}　/　{date(p.deadline)}　/　{p.skills}
                      </small>
                    </div>
                    <em className={p.status}>{p.status}</em>
                    <ArrowUpRight />
                  </button>
                ))}
                {!rows.length && !busy && !error && (
                  <div className="empty">
                    <FolderOpen size={44} />
                    <h2>
                      {list.length
                        ? "No matching projects"
                        : "Post your first project"}
                    </h2>
                    {list.length
                      ? "Try a different skill or status."
                      : "Start with a title, skills and a budget."}
                  </div>
                )}
              </>
            ) : form ? (
              <form onSubmit={save}>
                <label>
                  Project title
                  <input
                    required
                    name="title"
                    minLength={3}
                    maxLength={100}
                    defaultValue={item?.title}
                    placeholder="Olive storefront redesign"
                  />
                </label>
                <label>
                  Description & deliverables
                  <textarea
                    required
                    name="description"
                    minLength={10}
                    maxLength={2000}
                    defaultValue={item?.description}
                    placeholder="Describe what the freelancer should deliver."
                  />
                </label>
                <label>
                  Required skills
                  <input
                    name="skills"
                    required
                    maxLength={180}
                    defaultValue={item?.skills}
                    placeholder="Figma, UI design"
                  />
                </label>
                <label>
                  Budget (PKR)
                  <input
                    name="budget"
                    type="number"
                    required
                    min="1"
                    max="100000000"
                    defaultValue={item?.budget}
                  />
                </label>
                <label>
                  Deadline
                  <input
                    name="deadline"
                    type="date"
                    required
                    min={
                      closed
                        ? undefined
                        : new Date(Date.now() + 18000000)
                            .toISOString()
                            .slice(0, 10)
                    }
                    defaultValue={item?.deadline}
                  />
                </label>
                <div className="actions">
                  <button disabled={busy} className="primary">
                    {item ? "Save changes" : "Post project"}
                  </button>
                  <button
                    disabled={busy}
                    type="button"
                    onClick={() => go(item ? "detail" : "list", item)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <dl>
                  {[
                    ["Description & deliverables", item.description],
                    ["Required skills", item.skills],
                    ["Budget", money(item.budget)],
                    ["Deadline", date(item.deadline)],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="actions">
                  <button
                    disabled={busy}
                    className="primary"
                    onClick={() => go("form", item)}
                  >
                    <Pencil />
                    Edit project
                  </button>
                  <button
                    disabled={busy}
                    onClick={() =>
                      run(async () =>
                        go(
                          "detail",
                          await api("/" + item.id, "PUT", {
                            ...item,
                            status: closed ? "Open" : "Closed",
                          }),
                          "Status updated.",
                        ),
                      )
                    }
                  >
                    {closed ? "Reopen listing" : "Close listing"}
                  </button>
                  <button
                    disabled={busy}
                    className="danger"
                    onClick={() => {
                      if (confirm("Permanently delete “" + item.title + "”?"))
                        run(async () => {
                          await api("/" + item.id, "DELETE");
                          setList(await api());
                          setQuery("");
                          setFilter("All");
                          go("list", null, "Project deleted.");
                        });
                    }}
                  >
                    <Trash2 />
                    Delete project
                  </button>
                </div>
              </>
            )}
          </section>
          <aside>
            <article>
              <div className="bars">
                {[22, 30, 38, 46, 54].map((height) => (
                  <i key={height} style={{ height }} />
                ))}
              </div>
              <h2>
                {listing
                  ? "Client workspace"
                  : form
                    ? "Writing a brief"
                    : item.status}
              </h2>
              <p>
                {listing
                  ? "Open listings accept new proposals. Close a listing to stop applications."
                  : form
                    ? "Include the final file format, scope and review milestones."
                    : closed
                      ? "Your listing is saved and closed to new applications."
                      : "New proposals are welcome until you close this listing."}
              </p>
            </article>
            <button
              className="jump"
              disabled={busy}
              onClick={() => (listing ? go("form") : home())}
            >
              <small>
                {listing
                  ? list.filter((p) => p.status === "Open").length +
                    " OPEN LISTINGS"
                  : "WORKSPACE"}
              </small>
              {listing ? "Post a project" : "My projects"} <ArrowUpRight />
            </button>
          </aside>
        </div>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
