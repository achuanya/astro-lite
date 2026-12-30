/**
 * CustomShiki transformer that adds file name labels to code blocks.
 *
 * This transformer looks for the `file="filename"` meta attribute in code blocks
 * and creates a styled label showing the filename. It supports two different
 * styling options.
 *
 * @param {Object} options - Configuration options for the transformer
 * @param {string} [options.style="v2"] - The styling variant to use
 *   - `"v1"`: Tab-style with rounded top corners, positioned at top-left
 *   - `"v2"`: Tab-style without border/radius, flush to the code block's
 *     top-left corner and protruding upward, sharing the block's background
 *     and left rule
 */
export const transformerFileName = ({ style = "v2" } = {}) => ({
  root(hast) {
    hast.children = hast.children.map(child => {
      if (child?.type === "element" && child.tagName === "pre") {
        return {
          type: "element",
          tagName: "div",
          properties: { class: ["relative"] },
          children: [child],
        };
      }
      return child;
    });
  },
  pre(node) {
    // Add CSS custom property to the node
    const fileNameOffset = style === "v1" ? "0.75rem" : "-0.75rem";
    node.properties.style =
      (node.properties.style || "") + `--file-name-offset: ${fileNameOffset};`;
    node.properties.tabindex = "0";

    // Add copy button (SSR) so it paints in place on first render and never
    // appears after JS hydration.
    node.children.push({
      type: "element",
      tagName: "button",
      properties: {
        type: "button",
        "aria-label": "Copy code",
        class: [
          "copy-code absolute end-3 top-(--file-name-offset)",
          "rounded bg-muted border border-muted px-2 py-1",
          "text-xs leading-4 text-foreground font-medium",
        ],
      },
      children: [{ type: "text", value: "Copy" }],
    });

    const raw = this.options.meta?.__raw?.split(" ");

    if (!raw) return;

    const metaMap = new Map();

    for (const item of raw) {
      const [key, value] = item.split("=");
      if (!key || !value) continue;
      metaMap.set(key, value.replace(/["'`]/g, ""));
    }

    const file = metaMap.get("file");

    if (!file) return;

    // Add additional margin to code block（为向上凸出的文件名标签留出空间）
    this.addClassToHast(
      node,
      `mt-10 ${style === "v1" ? "rounded-tl-none" : ""}`
    );

    // Add file name to code block
    // v2：标签紧贴代码块左上角、向上凸出（bottom-full），无自身边框和圆角，
    //     背景与左侧竖线沿用代码块的 token，与代码块视觉上连为一体。
    //     -left-[2px] / border-l-[2px] 需与 typography.css 中 pre 的左侧竖线宽度保持一致。
    node.children.push({
      type: "element",
      tagName: "span",
      properties: {
        class: [
          "absolute px-3 py-1.5 text-code-filename-text text-xs font-medium leading-4",
          style === "v1"
            ? "left-0 -top-6 rounded-t-md border border-b-0 bg-muted/50"
            : "bottom-full -left-[2px] bg-code-block-bg border-l-[2px] border-l-code-block-border",
        ],
      },
      children: [
        {
          type: "text",
          value: file,
        },
      ],
    });
  },
});
