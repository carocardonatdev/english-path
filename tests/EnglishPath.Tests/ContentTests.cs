using EnglishPath.Core;

namespace EnglishPath.Tests;

public sealed class ContentTests : IDisposable
{
    private readonly string _root = Directory.CreateTempSubdirectory("english-tests-").FullName;

    public void Dispose() => Directory.Delete(_root, recursive: true);

    [Fact]
    public void Loads_units_lessons_and_vocabulary_in_order()
    {
        AddUnit("u02-past", 2);
        AddUnit("u01-work", 1);
        Write("units/u01-work/l2-second", Lesson(2));
        Write("units/u01-work/l1-first", Lesson(1));
        Write("units/u02-past/l1-first", Lesson(1));

        var catalog = ContentLoader.Load(_root);

        Assert.Equal(["u01-work/l1-first", "u01-work/l2-second", "u02-past/l1-first"], catalog.Lessons.Select(l => l.Id));
        Assert.Equal("u02-past/l1-first", catalog.Neighbours(catalog.Lessons[1]).Next?.Id);
        Assert.Equal("deploy", catalog.Units[0].Vocabulary[0].Term);
    }

    [Fact]
    public void Reports_broken_exercises()
    {
        AddUnit("u01-work", 1);
        Write("units/u01-work/l1-first", Lesson(1, """
            ```quiz
            ? Where does he work?
            - At home
            - In an office
            ```

            ```gap
            He works at home.
            ```

            ```fix
            He work at home
            ```
            """));

        var exception = Assert.Throws<ContentException>(() => ContentLoader.Load(_root));

        Assert.Equal(3, exception.Errors.Count);
    }

    [Fact]
    public void Ignores_ordinary_code_blocks()
    {
        Assert.Empty(Widgets.Find("```csharp\nvar x = 1;\n```"));
    }

    [Fact]
    public void Exercise_blocks_reach_the_page_as_code_for_the_script()
    {
        Assert.Contains("class=\"language-gap\"", MarkdownRenderer.ToHtml("```gap\nI {work}.\n```"));
        Assert.DoesNotContain("<script", MarkdownRenderer.ToHtml("<script>alert(1)</script>"));
    }

    private void AddUnit(string slug, int number)
    {
        Directory.CreateDirectory(Path.Combine(_root, "units", slug));
        Write($"units/{slug}/_unit", $"---\ntitle: Unit\nnumber: {number}\nlevel: A2\nsummary: S\n---\n```vocab\ndeploy | desplegar | We deploy on Fridays.\n```\n");
    }

    private static string Lesson(int number, string body = "Text") =>
        $"---\ntitle: Lesson\nnumber: {number}\nminutes: 60\nsummary: S\n---\n{body}\n";

    private void Write(string path, string text) => File.WriteAllText(Path.Combine(_root, path + ".md"), text);
}
