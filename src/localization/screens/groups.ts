const COPY = {
  en: { group: "Group", groups: "Groups", all: "All groups", ungrouped: "Ungrouped", create: "New group", manage: "Manage groups", name: "Group name", save: "Save", cancel: "Cancel", delete: "Delete", rename: "Rename", empty: "No groups yet. Create one to organize this list.", select: "Select group", createError: "Could not create group.", updateError: "Could not rename group.", deleteError: "Could not delete group.", deleteTitle: "Delete group?", deleteMessage: "Its items will be moved to Ungrouped.", confirm: "Delete" },
  ta: { group: "குழு", groups: "குழுக்கள்", all: "அனைத்து குழுக்கள்", ungrouped: "குழுவற்றவை", create: "புதிய குழு", manage: "குழுக்களை நிர்வகி", name: "குழு பெயர்", save: "சேமி", cancel: "ரத்து", delete: "நீக்கு", rename: "மறுபெயரிடு", empty: "குழுக்கள் இல்லை. பட்டியலை ஒழுங்குபடுத்த ஒன்றை உருவாக்கவும்.", select: "குழுவைத் தேர்ந்தெடு", createError: "குழுவை உருவாக்க முடியவில்லை.", updateError: "குழுவை மறுபெயரிட முடியவில்லை.", deleteError: "குழுவை நீக்க முடியவில்லை.", deleteTitle: "குழுவை நீக்கவா?", deleteMessage: "அதிலுள்ள உருப்படிகள் குழுவற்றவையாக மாற்றப்படும்.", confirm: "நீக்கு" },
  hi: { group: "समूह", groups: "समूह", all: "सभी समूह", ungrouped: "बिना समूह", create: "नया समूह", manage: "समूह प्रबंधित करें", name: "समूह का नाम", save: "सहेजें", cancel: "रद्द करें", delete: "हटाएँ", rename: "नाम बदलें", empty: "अभी कोई समूह नहीं है। सूची व्यवस्थित करने के लिए एक बनाएँ।", select: "समूह चुनें", createError: "समूह नहीं बनाया जा सका।", updateError: "समूह का नाम नहीं बदला जा सका।", deleteError: "समूह नहीं हटाया जा सका।", deleteTitle: "समूह हटाएँ?", deleteMessage: "उसके आइटम बिना समूह में चले जाएँगे।", confirm: "हटाएँ" },
} as const;

export function getGroupsCopy(language: "en" | "ta" | "hi") {
  return COPY[language] ?? COPY.en;
}
