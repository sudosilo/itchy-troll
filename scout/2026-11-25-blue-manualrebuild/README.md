Manual Rebuild

Manual Rebuild is a tool for turning figures from a repair manual into parts you can view in 3D.

A parts studio traces each figure into polygon parts and exports them as SVG. An exploded 3D view lets you spin the model and pull it apart with a slider. A book mode turns manual pages like a real book, and a library combines books. Dragging a figure off a page lifts it into a 3D wireframe with sizes pinned to its edges. It is built on the Hub View three.js setup.

Latest change. 2026-12-02, v11. Web path. A Web path button in the Trace tools sends the figure to Claude, which follows the web from the unwind or infeed, over every roller in threading order, to the rewind or outfeed, and adds the cabinets and stands it passes. The result opens in Web Path 3D as a new layout of its own, with unwind and rewind rolls, numbered rollers and a note on each step. The traced path is saved on the figure so it opens again without asking Claude. New server function api/2026-11-25-blue-manualrebuild-v3-webpath.js.

The full history is in CHANGELOG.md.
