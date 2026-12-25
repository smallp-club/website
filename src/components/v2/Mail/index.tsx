/** Mail-Adresse als Text. Das @ steht in einem eigenen Element, damit Cloudflare die Adresse
 *  nicht durch „[email protected]“ ersetzt. Sonst passt das HTML nicht mehr zu React, und die
 *  ganze Seite wird beim Laden noch einmal aufgebaut. */
export function Mail({ an, bei = 'smallp.club' }: { an: string; bei?: string }) {
  return (
    <>
      {an}
      <span>@</span>
      {bei}
    </>
  );
}
