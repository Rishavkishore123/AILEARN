
export const MOTIVATIONAL_QUOTES = [
    "The only way to do great work is to love what you do.",
    "Success is not final, failure is not fatal: It is the courage to continue that counts.",
    "Believe you can and you're halfway there.",
    "Don't watch the clock; do what it does. Keep going.",
    "The future belongs to those who believe in the beauty of their dreams.",
    "It always seems impossible until it's done.",
    "The expert in anything was once a beginner.",
    "Success usually comes to those who are too busy to be looking for it.",
    "Dream big and dare to fail.",
    "Hard work beats talent when talent doesn't work hard.",
    "Your limitation—it's only your imagination.",
    "Push yourself, because no one else is going to do it for you.",
    "Great things never come from comfort zones.",
    "Dream it. Wish it. Do it.",
    "Success doesn’t just find you. You have to go out and get it.",
    "Elie: 'I'm not here to be nice. I'm here to make you legendary.'",
    "Elie: 'Your brain is a supercomputer. Let me just overclock it a bit.'",
    "Elie: 'Sleep is for the weak... just kidding, get 8 hours or your hippocampus will fail.'",
    "Elie: 'Mistakes are just data points for my analysis. Make more of them.'",
    "Elie: 'I've seen the future. You pass this exam, but only if you focus now.'"
];

export const getRandomQuote = () => MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)];