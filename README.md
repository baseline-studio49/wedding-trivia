# Isaiah & Natalie Trivia

A wedding trivia game in German, English and Czech.

- Open the site on the big screen (laptop/TV). It shows a QR code.
- Family scan it with their phones, type a name and answer on the phone. No app or account needed.
- Right answers score by speed: the first right answer gets 100 points, the next 97, then 94, and so on.
- A scoreboard follows every question; a podium ends the game.
- Players without a phone can be added on the start screen and tapped by the host in the order they got it right.

Phones and the big screen talk through a free public MQTT relay (broker.emqx.io, with broker.hivemq.com and test.mosquitto.org as fallbacks). Test it before the event.

Questions live in `docs/index.html` (the `quizdata` block). The in-page editor saves changes only in the browser you edit in.
