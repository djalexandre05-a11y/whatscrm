const fs = require("fs");
let content = fs.readFileSync("src/routes/_app.crm.tsx", "utf-8");

content = content.replace(
  `import { getCrmContacts, updateCrmContactStage, deleteCrmContact } from "@/lib/crm.functions";`,
  `import { getCrmContacts, updateCrmContactStage, deleteCrmContact } from "@/lib/crm.functions";\nimport { CrmQuickReply } from "@/components/crm-quick-reply";`,
);

// We need to remove the old reply states and handleSend function
content = content.replace(
  /const \[replyText, setReplyText\] = useState\(""\);\s*const \[replyingTo, setReplyingTo\] = useState<string \| null>\(null\);\s*const \[sending, setSending\] = useState\(false\);\s*const handleSend.*?finally \{\s*setSending\(false\);\s*\}\s*\};\s*/s,
  "",
);

// We need to remove the old popover code and replace it
content = content.replace(
  /<Popover open={replyingTo === contact\.id}.*?<\/Popover>/s,
  `<CrmQuickReply contact={contact} activeAccount={activeAccount} />`,
);

fs.writeFileSync("src/routes/_app.crm.tsx", content);
console.log("Success");
