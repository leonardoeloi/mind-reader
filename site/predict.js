/* The page's stand-in for the model: a phrase list and a longest-suffix match.
   No network, no storage. The app itself runs a language model.
   shortcut: only knows the phrases below, replace with a real in-browser model if visitors expect more. */
(function (root) {
  "use strict";

  var PHRASES = [
    "Your Mac knows how that sentence ends.",
    "Hi Priya, thanks for getting back to me so quickly. I'll send the final version before lunch on Thursday.",
    "Yes, still on for Thursday. I'll bring the printed copies and the good coffee.",
    "Pick up bread, tomatoes and something nice for dinner on the way home.",
    "Thanks for getting back to me so quickly.",
    "Thanks for the update. I'll take a look this afternoon and let you know what I think.",
    "Thanks for your help with this, I really appreciate it.",
    "Thank you for taking the time to meet with me yesterday.",
    "Thank you so much for the lovely dinner last night.",
    "Thanks again, and have a great weekend.",
    "Let me know if you have any questions or if anything is unclear.",
    "Let me know what works best for you.",
    "Let me check with the team and get back to you tomorrow.",
    "Let's catch up next week when things have calmed down a little.",
    "Let's move the meeting to Friday morning instead.",
    "Can we move our call to tomorrow afternoon? Something came up on my side.",
    "Can you send me the latest version when you get a chance?",
    "Can you take a look at this before the end of the day?",
    "Could you share the notes from yesterday's meeting?",
    "Could we find thirty minutes this week to talk it through?",
    "I'll send you the details later today.",
    "I'll be there in about ten minutes.",
    "I'll let you know as soon as I hear back from them.",
    "I'm running a few minutes late, start without me.",
    "I'm looking forward to seeing you on Saturday.",
    "I'm sorry for the late reply, it has been a busy week.",
    "I'm happy to help with whatever you need.",
    "I am writing to ask about the apartment you have listed for rent.",
    "I just wanted to check in and see how everything is going.",
    "I just finished reading your proposal and I have a couple of thoughts.",
    "I think we should wait until we have the final numbers.",
    "I think that sounds like a great idea.",
    "I would love to hear more about how it went.",
    "I have attached the invoice for this month.",
    "I hope you are doing well and enjoying the sunshine.",
    "I hope this email finds you well.",
    "I can't make it tonight, but let's do something next week.",
    "I don't think we need another meeting for this.",
    "I was wondering if you had time for a quick call this week.",
    "I need to finish this first, then I'm all yours.",
    "Sorry for the late reply, it has been a busy week.",
    "Sorry I missed your call, I was in a meeting.",
    "Sounds good to me, see you then.",
    "Sounds great, let's do it.",
    "Looking forward to hearing from you.",
    "Looking forward to working with you on this.",
    "Just a quick reminder that the deadline is on Friday.",
    "Just checking in to see if you had a chance to look at this.",
    "Please find attached the document we talked about.",
    "Please let me know if you need anything else from me.",
    "Please feel free to reach out if you have any questions.",
    "Do you have time for a quick call this afternoon?",
    "Do you want to grab lunch tomorrow?",
    "Are you free for dinner on Friday night?",
    "Are we still on for tomorrow morning?",
    "What time should we meet tomorrow?",
    "What do you think about moving the launch to next week?",
    "When you get a chance, could you review the latest draft?",
    "Would you mind sending me the address again?",
    "Happy birthday! I hope you have a wonderful day with the people you love.",
    "Congratulations on the new job! You are going to do great.",
    "Good morning! I hope you had a relaxing weekend.",
    "Good morning everyone, here is the plan for today.",
    "Good morning Priya, thanks for getting back to me so quickly. I'll send the final version before lunch on Thursday.",
    "Good afternoon Priya, thanks for getting back to me so quickly. I'll send the final version before lunch on Thursday.",
    "Good evening Priya, thanks for getting back to me so quickly. I'll send the final version before lunch on Thursday.",
    "Hello, I would like to book a table for two on Saturday evening.",
    "Hey, how was your weekend?",
    "Hey, do you want to grab lunch tomorrow?",
    "Hi team, here is a quick summary of what we agreed today.",
    "Hi, I hope you are doing well.",
    "Following up on our conversation from last week, here are the next steps.",
    "As discussed, I have attached the updated version of the plan.",
    "As soon as I know more, I'll let you know.",
    "The meeting has been moved to three o'clock on Thursday.",
    "The next step is to agree on a date and tell everyone.",
    "The project is on track and we should be done by the end of the month.",
    "We should talk about this in person when you are back.",
    "We are planning to leave early on Saturday morning to avoid the traffic.",
    "We need to decide before the end of the week.",
    "My flight lands at six, so I should be home by eight.",
    "It was great to meet you yesterday, and I look forward to staying in touch.",
    "It would be great to have your feedback by Friday.",
    "If you have any questions, please don't hesitate to ask.",
    "If it's easier, we can talk about it on the phone.",
    "Don't forget to bring your passport and a warm jacket.",
    "See you tomorrow at the usual place.",
    "On my way, I'll be there in about ten minutes.",
    "No problem at all, take your time.",
    "Best regards, and have a great weekend.",
    "My name is on the reservation, just tell them you are with me.",
    "How are you doing? It has been far too long since we last talked.",
    "How about we meet at the station at half past seven?",
    "There is no rush, whenever you have a moment is fine.",
    "This is exactly what I was looking for, thank you so much.",
    "Obrigado pela mensagem, respondo ainda hoje à tarde.",
    "Bom dia! Tudo bem com você?",
    "Bom dia a todos, segue o resumo da reunião de ontem.",
    "Você pode me enviar a versão mais recente quando puder?",
    "Podemos marcar uma conversa rápida amanhã de manhã?",
    "Estou a caminho, chego em dez minutos.",
    "Fico à disposição para qualquer dúvida.",
    "Muchas gracias por tu ayuda, te escribo mañana.",
    "¿Podemos mover la reunión al viernes por la mañana?",
    "Merci beaucoup pour votre réponse, je reviens vers vous demain.",
    "Vielen Dank für die schnelle Antwort, ich melde mich morgen.",
    "Testing, one, two, three. Is this thing on?",
    "How do I get to your place from the station?",
    "Dear all, please find attached the agenda for tomorrow.",
    "Today I am working from home, so call me any time.",
    "Where should we meet, and what time works for you?",
    "Why don't we meet halfway and get some lunch?",
    "This looks great, thank you for the quick turnaround.",
    "The quick brown fox jumps over the lazy dog.",
    "Once upon a time there was a Mac that finished every sentence.",
    "Olá, tudo bem? Queria confirmar a nossa reunião de amanhã.",
    "Oi, tudo bem? Chego em dez minutos.",
    "Eu queria saber se você tem um tempinho esta semana.",
    "Meu voo chega às seis, então estarei em casa às oito.",
    "Hola, ¿cómo estás? Espero que todo vaya bien."
  ];

  var LOWER = PHRASES.map(function (p) { return p.toLowerCase(); });
  function boundary(s, i) { return i === 0 || /[\s¿¡("]/.test(s.charAt(i - 1)); }

  /* The rest of the best phrase after `text`, at most `max` words. "" when nothing fits. */
  function suggest(text, max) {
    var t = text.slice(-90).replace(/\u2019/g, "'").toLowerCase();
    // Each pass drops the leading word, so the first hit uses the longest context.
    for (var i = 0; i < t.length; i++) {
      if (!boundary(t, i) || /\s/.test(t.charAt(i))) continue;
      var tail = t.slice(i);
      if (tail.trim().length < 2) break;
      for (var p = 0; p < LOWER.length; p++) {
        var at = LOWER[p].indexOf(tail);
        while (at > -1 && !boundary(LOWER[p], at)) at = LOWER[p].indexOf(tail, at + 1);
        if (at < 0) continue;
        var rest = PHRASES[p].slice(at + tail.length);
        if (!rest.trim()) continue;
        // A finished sentence is not a prompt for an unrelated one.
        if (/^[.!?]/.test(rest) && rest.length === 1) return rest;
        return firstWords(rest, max);
      }
    }
    return "";
  }

  /* A leading fragment ("ks" after "than") counts as a word, as in the app. */
  function firstWords(s, max) {
    var m = s.match(new RegExp("^(?:\\s*\\S+){1," + max + "}"));
    return m ? m[0] : "";
  }
  function nextWord(ghost) { return firstWords(ghost, 1); }

  root.Predict = { suggest: suggest, nextWord: nextWord };
  if (typeof module !== "undefined") module.exports = root.Predict;
})(typeof window !== "undefined" ? window : globalThis);
