---
title: The incident
number: 2
minutes: 60
summary: Understand the story of a production problem and tell it in order.
---
## 1. Calentamiento (5 min)

Piensa en un problema de producción que te tocó resolver. En voz alta: ¿qué falló?, ¿qué hiciste primero? Una o dos frases, sin preocuparte por la gramática.

## 2. Escucha sin texto (12 min)

Priya cuenta en la reunión de la mañana lo que pasó anoche. Escucha dos veces sin texto.

```listen
Laura: Priya, can you tell us what happened last night?
Priya: Sure. At about eleven, I got an alert. The checkout page was very slow, and some customers couldn't pay.
Laura: Were you on call?
Priya: Yes, I was. First, I checked the logs, but I didn't see anything strange. Then I looked at the database, and I found out it was using almost one hundred percent of the CPU.
Daniel: Was it the release from yesterday?
Priya: That's what I thought, so I rolled back the release. But the problem didn't stop. It got worse.
Laura: Oh no.
Priya: In the end, it turned out a new report was running a very heavy query every minute. I disabled the report, and suddenly everything was normal again.
Laura: How long did the outage last?
Priya: About forty minutes. We didn't lose any data, but I'm going to write a postmortem today.
Laura: Great job, Priya. Thank you.
```

```quiz
? What was the first problem?
- The website went down completely
+ The checkout page was very slow
- The database lost data

? What did Priya check first?
+ The logs
- The database
- The release

? What happened after she rolled back the release?
- The problem stopped
+ The problem got worse
- Customers could pay again

? What was the real cause?
- A bug in the release
- A full disk
+ A report running a heavy query every minute

? How long did the outage last?
- Four minutes
+ About forty minutes
- Four hours
```

Ahora con texto. Fíjate en las palabras que ordenan la historia: *first, then, in the end, suddenly*. Son las que hacen que una historia se entienda fácil.

## 3. Dictado (10 min)

```dictation
At about eleven, I got an alert.
I checked the logs, but I didn't see anything strange.
I found out it was using almost one hundred percent of the CPU.
It turned out a new report was running a very heavy query.
We didn't lose any data.
```

## 4. Shadowing (12 min)

```shadow
Can you tell us what happened last night?
First, I checked the logs.
That's what I thought, so I rolled back the release.
In the end, it turned out the report was the problem.
Suddenly everything was normal again.
```

## 5. Ordena la historia (8 min)

```order
First I checked the logs
Then I looked at the database
In the end we disabled the report
```

```gap
Some customers {couldn't|can't} pay.
I {found|find} out the database was very busy.
The problem {got|get} worse.
How long {did|do} the outage {last|last}?
We {didn't|not} {lose|lose} any data.
```

## 6. Habla (8 min)

Este tipo de historia aparece en casi todas las entrevistas: *Tell me about a production problem you solved.*

```speak
Tell the story of a production problem: what happened, what you checked first, what the cause was, and how it ended.
---
use: first, then, found out, it turned out, in the end
```

## 7. Escribe (5 min)

```write
Write a short incident summary for your team (5 sentences): what happened, the cause, the fix, and the impact.
---
Yesterday at 3 pm the login service went down for 25 minutes.
We got an alert and first we checked the logs.
It turned out a certificate expired that morning.
We renewed the certificate and restarted the service, and then everything worked again.
No data was lost. Next week we're going to add an alert for certificates.
```
