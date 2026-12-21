using System.Text.RegularExpressions;

namespace EnglishPath.Core;

/// <summary>
/// Exercises are written as fenced code blocks, such as <c>```quiz</c>. Markdown renders them as code,
/// and site.js turns them into interactive widgets. This class checks their format at build time.
/// </summary>
public static partial class Widgets
{
    public static readonly IReadOnlySet<string> Types = new HashSet<string>
    {
        "listen", "quiz", "gap", "dictation", "shadow", "order", "fix", "speak", "write", "vocab"
    };

    public static IEnumerable<(string Type, string Text)> Find(string markdown) =>
        Fence().Matches(markdown.ReplaceLineEndings("\n"))
            .Select(m => (m.Groups[1].Value, m.Groups[2].Value))
            .Where(block => Types.Contains(block.Item1));

    public static IEnumerable<string> Validate(string type, string text)
    {
        var lines = text.Split('\n').Select(l => l.Trim()).ToArray();
        var filled = lines.Where(l => l.Length > 0).ToArray();
        if (filled.Length == 0)
        {
            yield return "is empty";
            yield break;
        }

        switch (type)
        {
            case "quiz":
                foreach (var question in Blocks(lines))
                {
                    if (!question[0].StartsWith("? ", StringComparison.Ordinal))
                    {
                        yield return $"a question must start with '? ': '{question[0]}'";
                        continue;
                    }

                    var options = question.Count(l => l.StartsWith("- ", StringComparison.Ordinal) || l.StartsWith("+ ", StringComparison.Ordinal));
                    var correct = question.Count(l => l.StartsWith("+ ", StringComparison.Ordinal));
                    if (options < 2 || correct != 1)
                    {
                        yield return $"'{question[0]}' needs two or more options and exactly one marked with '+'";
                    }
                }

                break;
            case "gap":
                foreach (var line in filled)
                {
                    if (!Gap().IsMatch(line) || line.Count(c => c == '{') != line.Count(c => c == '}'))
                    {
                        yield return $"'{line}' needs each answer in {{braces}}";
                    }
                }

                break;
            case "fix":
                foreach (var line in filled.Where(l => !l.Contains(" => ", StringComparison.Ordinal)))
                {
                    yield return $"'{line}' must be 'wrong sentence => right sentence'";
                }

                break;
            case "order":
                foreach (var line in filled.Where(l => l.Split(' ', StringSplitOptions.RemoveEmptyEntries).Length < 3))
                {
                    yield return $"'{line}' needs at least three words";
                }

                break;
            case "vocab":
                foreach (var line in filled.Where(l => l.Split(" | ").Length != 3))
                {
                    yield return $"'{line}' must be 'word | meaning | example'";
                }

                break;
            case "write":
                if (!lines.Contains("---"))
                {
                    yield return "needs a model answer after a '---' line";
                }

                break;
        }
    }

    public static IReadOnlyList<VocabItem> ParseVocabulary(string markdown) =>
        Find(markdown)
            .Where(block => block.Type == "vocab")
            .SelectMany(block => block.Text.Split('\n'))
            .Select(line => line.Trim().Split(" | "))
            .Where(parts => parts.Length == 3)
            .Select(parts => new VocabItem(parts[0].Trim(), parts[1].Trim(), parts[2].Trim()))
            .ToArray();

    private static IEnumerable<string[]> Blocks(string[] lines)
    {
        var current = new List<string>();
        foreach (var line in lines.Append(""))
        {
            if (line.Length > 0)
            {
                current.Add(line);
            }
            else if (current.Count > 0)
            {
                yield return current.ToArray();
                current.Clear();
            }
        }
    }

    [GeneratedRegex(@"^```([a-z]+)[ \t]*\n(.*?)\n```", RegexOptions.Singleline | RegexOptions.Multiline)]
    private static partial Regex Fence();

    [GeneratedRegex(@"\{[^{}|]+(\|[^{}]*)?\}")]
    private static partial Regex Gap();
}
