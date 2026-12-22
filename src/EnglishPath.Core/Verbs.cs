using System.Text.RegularExpressions;

namespace EnglishPath.Core;

public enum EdSound { None, T, D, Id }

/// <summary>One line of <c>content/verbs.txt</c>, with the forms derived from the base.</summary>
public sealed record Verb(
    string Base,
    IReadOnlyList<string> Past,
    IReadOnlyList<string> Participle,
    string Meaning,
    string PresentExample,
    string PastExample,
    string PerfectExample,
    string Memory = "")
{
    public string Slug => Conjugator.Slug(Base);

    /// <summary>Regular when the first form of both is the -ed form, even if there is an irregular alternative (burned / burnt).</summary>
    public bool IsRegular => Past[0] == Conjugator.RegularPast(Base) && Participle[0] == Past[0];

    public string ThirdPerson => Conjugator.ThirdPerson(Base);

    public string Ing => Conjugator.Ing(Base);

    public EdSound Sound => IsRegular ? Conjugator.Sound(Base) : EdSound.None;

    /// <summary>Every form of the verb, longest first, to highlight it inside a sentence.</summary>
    public IReadOnlyList<string> AllForms =>
        new[] { Base, ThirdPerson, Ing }.Concat(Past).Concat(Participle)
            .Distinct(StringComparer.OrdinalIgnoreCase).OrderByDescending(f => f.Length).ToArray();
}

/// <summary>Spelling rules for English verb forms. Phrasal verbs change only their first word.</summary>
public static partial class Conjugator
{
    // Verbs that double the last consonant: run → running, stop → stopped.
    private static readonly HashSet<string> Doubling =
    [
        "run", "swim", "cut", "set", "put", "get", "begin", "forget", "forbid", "hit", "quit", "shut", "bet",
        "win", "let", "stop", "plan", "sit", "chat", "jog", "drop", "shop", "admit", "prefer", "refer", "commit", "occur"
    ];

    public static string Slug(string verb) => verb.Trim().ToLowerInvariant().Replace(' ', '-');

    public static string ThirdPerson(string verb) => OnFirstWord(verb, word => word switch
    {
        "have" => "has",
        "be" => "is",
        _ when Regex.IsMatch(word, "(s|sh|ch|x|z|o)$") => word + "es",
        _ when Regex.IsMatch(word, "[^aeiou]y$") => word[..^1] + "ies",
        _ => word + "s"
    });

    public static string Ing(string verb) => OnFirstWord(verb, word => word switch
    {
        _ when word.EndsWith("ie", StringComparison.Ordinal) => word[..^2] + "ying",
        _ when Doubling.Contains(word) => word + word[^1] + "ing",
        _ when word.EndsWith('e') && !Regex.IsMatch(word, "(ee|ye|oe)$") && word.Length > 2 => word[..^1] + "ing",
        _ => word + "ing"
    });

    public static string RegularPast(string verb) => OnFirstWord(verb, word => word switch
    {
        _ when word.EndsWith('e') => word + "d",
        _ when Regex.IsMatch(word, "[^aeiou]y$") => word[..^1] + "ied",
        _ when Doubling.Contains(word) => word + word[^1] + "ed",
        _ => word + "ed"
    });

    /// <summary>How the -ed of a regular verb sounds: /ɪd/ after t and d, /t/ after voiceless sounds, /d/ after the rest.</summary>
    public static EdSound Sound(string verb)
    {
        var word = verb.Split(' ')[0];
        if (Regex.IsMatch(word, "(t|d|te|de)$"))
        {
            return EdSound.Id;
        }

        // "se" can sound like s (erase) or z (close, use), so those are listed one by one.
        return Regex.IsMatch(word, "(p|k|f|s|sh|ch|x|gh|ce|pe|ke)$") || word is "erase" or "promise" or "increase"
            ? EdSound.T
            : EdSound.D;
    }

    private static string OnFirstWord(string verb, Func<string, string> change)
    {
        var parts = verb.Trim().Split(' ', 2);
        return parts.Length == 1 ? change(parts[0]) : $"{change(parts[0])} {parts[1]}";
    }
}

public static partial class VerbHighlighter
{
    /// <summary>HTML-encodes the sentence and wraps every form of the verb in &lt;strong&gt;.</summary>
    public static string Highlight(Verb verb, string sentence)
    {
        var pattern = @"\b(" + string.Join("|", verb.AllForms.Select(Regex.Escape)) + @")\b";
        var html = System.Net.WebUtility.HtmlEncode(sentence);
        return Regex.Replace(html, pattern, m => $"<strong>{m.Value}</strong>", RegexOptions.IgnoreCase);
    }
}

public static class VerbLoader
{
    public const string FileName = "verbs.txt";

    public static IReadOnlyList<Verb> Load(string contentPath, List<string> errors)
    {
        var file = Path.Combine(contentPath, FileName);
        if (!File.Exists(file))
        {
            return [];
        }

        var verbs = new List<Verb>();
        var lineNumber = 0;
        foreach (var raw in File.ReadLines(file))
        {
            lineNumber++;
            var line = raw.Trim();
            if (line.Length == 0 || line.StartsWith('#'))
            {
                continue;
            }

            var parts = line.Split(" | ").Select(p => p.Trim()).ToArray();
            if (parts.Length is < 7 or > 8 || parts.Any(p => p.Length == 0))
            {
                errors.Add($"{FileName} line {lineNumber}: needs base | past | participle | meaning | 3 examples | memory sentence");
                continue;
            }

            verbs.Add(new Verb(parts[0], Forms(parts[1]), Forms(parts[2]), parts[3], parts[4], parts[5], parts[6],
                parts.Length == 8 ? parts[7] : ""));
        }

        errors.AddRange(verbs.GroupBy(v => v.Slug).Where(g => g.Count() > 1)
            .Select(g => $"{FileName}: '{g.Key}' appears more than once"));
        return verbs.OrderBy(v => v.Base, StringComparer.Ordinal).ToArray();
    }

    private static string[] Forms(string text) => text.Split(" / ").Select(f => f.Trim()).ToArray();
}
