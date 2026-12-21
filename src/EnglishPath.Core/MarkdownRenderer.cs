using Markdig;

namespace EnglishPath.Core;

public static class MarkdownRenderer
{
    // Raw HTML is disabled; exercises are fenced code blocks that site.js turns into widgets.
    private static readonly MarkdownPipeline Pipeline = new MarkdownPipelineBuilder()
        .UsePipeTables()
        .UseTaskLists()
        .UseAutoIdentifiers()
        .DisableHtml()
        .Build();

    public static string ToHtml(string markdown) => Markdown.ToHtml(markdown, Pipeline);
}
