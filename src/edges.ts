/** "when …", "only …" and friends already read as conditions; others get an "if". */
export const conditionText = (condition: string) =>
  /^(when|whenever|only|unless|once|after|before|if)\b/i.test(condition) ? condition : `if ${condition}`
