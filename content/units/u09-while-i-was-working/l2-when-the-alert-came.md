---
title: When the alert came
number: 2
minutes: 60
summary: A detailed incident story with background, events and timing.
---
## 1. Warm-up (5 min)

What were you doing yesterday at 8 pm? And at 11 pm? Say two sentences with *I was...*

## 2. Listen without the text (12 min)

Priya presents a postmortem to the team. Listen twice.

```listen
Priya: Okay, here's what happened on Saturday night. At around ten, I was having dinner with my family when I got the first alert.
Priya: At that moment, the payment service was returning errors for about thirty percent of the requests.
Priya: I opened my laptop and checked the dashboards. While I was looking at the logs, Daniel joined the call. He wasn't on call, but he saw the messages and wanted to help.
Priya: We noticed that the errors were coming from only one region. Meanwhile, the customer support team was receiving calls from angry users.
Priya: While Daniel was checking the network, I found the real problem. A certificate in that region expired at nine fifty-eight.
Priya: We renewed it, and by ten forty everything was working again.
Priya: So, lessons learned: we need an alert for certificates, and we need to know who is on call for support too.
```

```quiz
? What was Priya doing when she got the alert?
- Watching a movie
+ Having dinner with her family
- Sleeping

? What percentage of requests had errors?
- Ten percent
+ About thirty percent
- All of them

? Was Daniel on call?
- Yes, he was
+ No, but he wanted to help

? What was the real problem?
- A network failure
+ A certificate expired in one region
- A bad release

? When was everything working again?
- At ten
+ By ten forty
- The next morning
```

## 3. Dictation (10 min)

```dictation
I was having dinner with my family when I got the first alert.
While I was looking at the logs, Daniel joined the call.
We noticed that the errors were coming from only one region.
Meanwhile, the support team was receiving calls.
By ten forty everything was working again.
```

## 4. Shadowing (13 min)

```shadow
I was having dinner with my family when I got the first alert.
While I was looking at the logs, Daniel joined the call.
Meanwhile, the support team was receiving calls from angry users.
We renewed it, and everything was working again.
```

## 5. Building a story (10 min)

A good story mixes both tenses:

1. **Set the scene** (past continuous): *It was Saturday. I was having dinner...*
2. **Something happens** (past simple): *...when I got an alert.*
3. **Actions in order** (past simple): *I opened my laptop. I checked...*
4. **Things in the background** (past continuous): *Meanwhile, support was receiving calls.*
5. **End** (past simple): *By 10:40 everything worked again.*

```order
I was sleeping when the phone rang
While we were testing the app it crashed
Meanwhile the customer was waiting on the call
```

## 6. Speak (5 min)

```speak
Tell the story of an incident or an urgent problem. Start with what you were doing when it started.
---
use: I was, when, while, meanwhile, by the time, in the end
```

## 7. Write (5 min)

```write
Write a short postmortem summary (5 or 6 sentences) for an incident, real or invented.
---
On Tuesday at 3 pm, while we were deploying version 2.4, the login page started to fail.
Users were getting a blank screen, and support was receiving a lot of tickets.
While the team was checking the deploy, I noticed a missing environment variable in the new configuration.
We added it and restarted the service. By 3:25 everything was working again.
Lesson learned: we're going to validate the configuration before every deploy.
```
