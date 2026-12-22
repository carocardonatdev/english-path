using EnglishPath.Core;

namespace EnglishPath.Tests;

public sealed class VerbTests
{
    [Theory]
    [InlineData("work", "works", "working", "worked")]
    [InlineData("study", "studies", "studying", "studied")]
    [InlineData("run", "runs", "running", "runned")]
    [InlineData("make", "makes", "making", "maked")]
    [InlineData("watch", "watches", "watching", "watched")]
    [InlineData("lie to", "lies to", "lying to", "lied to")]
    [InlineData("agree", "agrees", "agreeing", "agreed")]
    [InlineData("have", "has", "having", "haved")]
    public void Derives_forms(string verb, string third, string ing, string regularPast)
    {
        Assert.Equal(third, Conjugator.ThirdPerson(verb));
        Assert.Equal(ing, Conjugator.Ing(verb));
        Assert.Equal(regularPast, Conjugator.RegularPast(verb));
    }

    [Theory]
    [InlineData("work", EdSound.T)]
    [InlineData("play", EdSound.D)]
    [InlineData("start", EdSound.Id)]
    [InlineData("decide", EdSound.Id)]
    [InlineData("erase", EdSound.T)]
    [InlineData("close", EdSound.D)]
    public void Knows_how_ed_sounds(string verb, EdSound sound) => Assert.Equal(sound, Conjugator.Sound(verb));

    [Fact]
    public void Tells_regular_from_irregular()
    {
        Assert.True(new Verb("burn", ["burned", "burnt"], ["burned", "burnt"], "", "", "", "").IsRegular);
        Assert.False(new Verb("go", ["went"], ["gone"], "", "", "", "").IsRegular);
    }
}
