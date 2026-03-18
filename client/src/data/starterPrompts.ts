export const getTimeBasedGreeting = (name: string = "cube"): string => {
  const hour = new Date().getHours();

  if (hour < 12) {
    const morningGreetings = [
      `Good morning, ${name}`,
      `Rise and shine, ${name}!`,
      `Hey there, ${name}`,
      `Ready to build, ${name}?`,
    ];
    return morningGreetings[Math.floor(Math.random() * morningGreetings.length)];
  } else if (hour < 18) {
    const afternoonGreetings = [
      `Hey ${name}, what're we building?`,
      `Afternoon, ${name}!`,
      `What can I help you build, ${name}?`,
      `Back at it, ${name}?`,
    ];
    return afternoonGreetings[Math.floor(Math.random() * afternoonGreetings.length)];
  } else {
    const eveningGreetings = [
      `Still coding, ${name}?`,
      `Evening, ${name}!`,
      `Night owl, are we ${name}?`,
      `Let's keep building, ${name}`,
    ];
    return eveningGreetings[Math.floor(Math.random() * eveningGreetings.length)];
  }
};

export const starterActions = [
  {
    id: "generate-script",
    label: "Generate script",
    prompt:
      "Generate a Roblox server script in Luau for a round-based obby checkpoint system with clear comments and setup notes.",
  },
  {
    id: "debug-luau",
    label: "Debug Luau",
    prompt:
      "Debug this Luau issue in a Roblox tool controller and explain the likely root cause before suggesting a fix:",
  },
  {
    id: "build-ui",
    label: "Build UI",
    prompt:
      "Design a Roblox HUD panel for a tycoon game with a clean hierarchy, reusable components, and implementation notes in Luau.",
  },
  {
    id: "refactor-module",
    label: "Refactor module",
    prompt:
      "Refactor a Roblox ModuleScript for readability and separation of concerns while preserving behavior. Show the revised structure and explain key changes.",
  },
  {
    id: "explain-error",
    label: "Explain error",
    prompt:
      "Explain this Roblox Studio error in plain language, then give me the exact steps to fix it and avoid it next time:",
  },
];
