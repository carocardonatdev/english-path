namespace EnglishPath.Core;

/// <summary>
/// Reads the small YAML subset used by content files: <c>key: value</c> pairs and
/// inline lists such as <c>[a, b]</c>, between two <c>---</c> lines.
/// </summary>
public sealed class FrontMatter
{
    private readonly Dictionary<string, string> _values;

    private FrontMatter(Dictionary<string, string> values, string body)
    {
        _values = values;
        Body = body;
    }

    public string Body { get; }

    public static FrontMatter Parse(string text)
    {
        var lines = text.TrimStart('\uFEFF').ReplaceLineEndings("\n").Split('\n');
        if (lines[0].Trim() != "---")
        {
            throw new FormatException("the file must start with a '---' line");
        }

        var end = Array.FindIndex(lines, 1, line => line.Trim() == "---");
        if (end < 0)
        {
            throw new FormatException("the front matter is never closed with a second '---' line");
        }

        var values = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        foreach (var line in lines[1..end])
        {
            if (string.IsNullOrWhiteSpace(line) || line.TrimStart().StartsWith('#'))
            {
                continue;
            }

            var colon = line.IndexOf(':');
            if (colon <= 0)
            {
                throw new FormatException($"expected 'key: value' but found '{line.Trim()}'");
            }

            var key = line[..colon].Trim();
            if (!values.TryAdd(key, Unquote(line[(colon + 1)..].Trim())))
            {
                throw new FormatException($"'{key}' appears more than once");
            }
        }

        return new FrontMatter(values, string.Join('\n', lines[(end + 1)..]).Trim());
    }

    public string Get(string key) => _values.GetValueOrDefault(key, "");

    public IReadOnlyList<string> GetList(string key) =>
        Get(key)
            .TrimStart('[')
            .TrimEnd(']')
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(Unquote)
            .ToArray();

    private static string Unquote(string value) =>
        value.Length >= 2 && value[0] == value[^1] && (value[0] is '"' or '\'')
            ? value[1..^1]
            : value;
}
