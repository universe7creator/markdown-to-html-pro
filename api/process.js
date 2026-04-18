// Markdown to HTML Pro - Process API
// Converts Markdown to clean HTML with various options

const { marked } = require('marked');

module.exports = async (req, res) => {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { markdown, options = {} } = req.body;

    if (!markdown || typeof markdown !== 'string') {
      return res.status(400).json({
        error: 'Missing or invalid markdown field',
        message: 'Please provide a markdown string to convert'
      });
    }

    // Configure marked options
    const markedOptions = {
      gfm: options.gfm !== false,
      breaks: options.breaks !== false,
      headerIds: options.headerIds !== false,
      mangle: false,
      sanitize: false,
      ...options.markedOptions
    };

    marked.setOptions(markedOptions);

    // Convert markdown to HTML
    const html = marked.parse(markdown);

    // Apply additional transformations
    let processedHtml = html;

    // Add syntax highlighting classes if requested
    if (options.syntaxHighlighting) {
      processedHtml = processedHtml.replace(
        /<pre><code class="language-(\w+)">/g,
        '<pre class="hljs"><code class="language-$1">'
      );
    }

    // Wrap in container if requested
    if (options.wrapperClass) {
      processedHtml = `<div class="${options.wrapperClass}">${processedHtml}</div>`;
    }

    // Add table classes if tables exist
    if (options.tableClass) {
      processedHtml = processedHtml.replace(
        /<table>/g,
        `<table class="${options.tableClass}">`
      );
    }

    // Statistics
    const stats = {
      inputLength: markdown.length,
      outputLength: processedHtml.length,
      wordCount: markdown.split(/\s+/).filter(w => w.length > 0).length,
      lineCount: markdown.split('\n').length,
      headingCount: (processedHtml.match(/<h[1-6]/g) || []).length,
      linkCount: (processedHtml.match(/<a /g) || []).length,
      imageCount: (processedHtml.match(/<img /g) || []).length,
      codeBlockCount: (processedHtml.match(/<pre><code/g) || []).length
    };

    return res.status(200).json({
      success: true,
      html: processedHtml,
      stats,
      options: markedOptions
    });

  } catch (error) {
    console.error('Markdown conversion error:', error);
    return res.status(500).json({
      error: 'Conversion failed',
      message: error.message
    });
  }
};
