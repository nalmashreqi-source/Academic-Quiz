# Updated diagrams
11 diagrams (01–11): 7 revised + 4 additional. English technical labels; Arabic descriptions in the root index.html and module scope.
- PNG for quick viewing; SVG for zoomable vector previews.
- DOT for Graphviz diagrams, JSON and PlantUML for sequence diagrams.
- render_diagrams.py is the reproducible generation source; run with Python, Graphviz dot and matplotlib installed. To regenerate after edits to a DOT file, use dot -Tpng file.dot -o file.png (similarly SVG). The Python script contains the canonical source of the generated content and will overwrite its outputs on rerun.
- Sequence PlantUML source generated from the same ordered messages; PlantUML is not installed, so those files were not compiled. PNG/SVG rendered using the included Python code. Notes mark conditional failure scenarios; the main arrows represent a successful flow.
- Class overview groups several actual use-case classes in one box for readability. ERD covers the module and assessment boundaries, not the entire platform.
- The prior ZIP remains unchanged. Do not add these files to the shared repo without team agreement.
