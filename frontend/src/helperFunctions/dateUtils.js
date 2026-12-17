export const formatMessageTime = ({ timestamp }) => {
    if (!timestamp) return "";
  
    const date = new Date(timestamp);
  
    if (Number.isNaN(date.getTime())) return "";
  
    return date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };