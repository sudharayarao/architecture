# Architecture

Interactive architecture diagrams for my projects, live at
**https://sudharayarao.dev/architecture/**.

Each diagram is a single standalone HTML file made with [Archify](https://github.com/tt-a1i/archify)
from a project's source code. Open one to explore it: hover or click a component, follow it to
its code on GitHub, and switch between light and dark themes.

| Project | Diagram |
|---|---|
| [Fullstack-Java-app](https://github.com/sudharayarao/Fullstack-Java-app) | [Contacts App: Angular + Node.js, Spring Boot, MySQL](https://sudharayarao.dev/architecture/diagrams/fullstack-java-app/contacts-app.html) |

## Add a diagram

1. Make the diagram with `/archify` in the project. Archify writes it to
   `.archify/<type>-<name>-<date>/<name>.html`.
2. Add it here (this copies the HTML, takes a thumbnail with headless Chrome or Edge, and rebuilds
   `index.html` and `diagrams.json`):

   ```bash
   node tools/add-diagram.mjs ../.archify/<folder>/<name>.html --project <Project-Name> \
        --summary "One or two sentences on what the diagram shows."
   ```

   Options: `--slug <name>` to rename the file, `--thumb <image.png>` to use your own thumbnail,
   `--no-thumb` to skip it. Running the command again for the same file updates it.
3. Add a row to the table above, then commit and push. GitHub Pages publishes it in about a minute.

## Layout

```
index.html                 the gallery (generated, do not edit by hand)
diagrams.json              the same list as data (generated)
diagrams/<project>/
    <name>.html            the Archify diagram
    <name>.json            title, project, summary, source repo and revision
    <name>.png             thumbnail for the gallery card
tools/add-diagram.mjs      add or update a diagram
tools/build-index.mjs      rebuild index.html and diagrams.json from diagrams/
```

To change the gallery's look, edit the template in `tools/build-index.mjs` and run
`node tools/build-index.mjs`.
