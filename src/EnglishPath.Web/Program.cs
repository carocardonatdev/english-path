using EnglishPath.Core;
using EnglishPath.Web;
using EnglishPath.Web.Commands;

try
{
    switch (args.FirstOrDefault())
    {
        case "validate":
            var catalog = ContentLoader.Load(ContentLocator.Find(Directory.GetCurrentDirectory()));
            Console.WriteLine($"Content is valid: {catalog.Units.Count} units, {catalog.Lessons.Count} lessons, " +
                $"{catalog.Grammar.Count} grammar pages, {catalog.Verbs.Count} verbs.");
            return 0;
        case "export":
            return await ExportCommand.RunAsync(args[1..]);
        default:
            await WebHost.Build(args).RunAsync();
            return 0;
    }
}
catch (ContentException exception)
{
    Console.Error.WriteLine($"Found {exception.Errors.Count} problem(s) in content/:");
    foreach (var error in exception.Errors)
    {
        Console.Error.WriteLine($"  {error}");
    }

    return 1;
}
