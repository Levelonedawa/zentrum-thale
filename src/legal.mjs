// Vorlage. Bitte vor der Veröffentlichung prüfen (lassen).
const need = (v, what) => v ? String(v).replace(/</g, '&lt;') : `<mark>[bitte eintragen: ${what}]</mark>`;
export const impressum = (c) => `
<h2>Angaben gemäß § 5 DDG</h2>
<p>${need(c.legal.entity, 'vollständiger Name des Vereins oder Trägers')}<br>${need(c.address.street, 'Straße und Hausnummer')}<br>${c.address.zip} ${c.address.city}</p>
<p>Vertreten durch: ${need(c.legal.representative, 'Name der vertretungsberechtigten Person')}</p>
<h2>Kontakt</h2>
<p>E-Mail: ${need(c.email, 'E-Mail-Adresse')}<br>Telefon: ${need(c.phone, 'Telefonnummer')}</p>
<h2>Registereintrag</h2>
<p>Registergericht: ${need(c.legal.register, 'Amtsgericht, falls eingetragen')}<br>Registernummer: ${need(c.legal.registerNumber, 'VR-Nummer, falls eingetragen')}</p>
<h2>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h2>
<p>${need(c.legal.responsible, 'Name und Anschrift')}</p>
<h2>Bildnachweis</h2>
<p>Zeichnungen: eigens für diese Website erstellt. Kartendaten: © OpenStreetMap-Mitwirkende.</p>`;
export const datenschutz = (c) => `
<h2>Verantwortliche Stelle</h2>
<p>${need(c.legal.entity, 'Name des Trägers')}, ${need(c.address.street, 'Straße')}, ${c.address.zip} ${c.address.city}, E-Mail: ${need(c.email, 'E-Mail-Adresse')}</p>
<h2>Das Wichtigste in Kürze</h2>
<p>Diese Website setzt keine Cookies, verwendet keine Statistik- oder Werbedienste und lädt Schriften nur vom eigenen Server.</p>
<h2>Hosting</h2>
<p>Die Website wird bei GitHub Pages gehostet, einem Dienst der GitHub, Inc., USA. Beim Aufruf verarbeitet GitHub technisch notwendige Daten, insbesondere die IP-Adresse, um die Seite auszuliefern und ihre Sicherheit zu gewährleisten. Rechtsgrundlage ist Art. 6 Abs. 1 Buchst. f DSGVO. Unser berechtigtes Interesse liegt im sicheren und zuverlässigen Betrieb der Website. Näheres steht in der Datenschutzerklärung von GitHub.</p>
<h2>Speicherung auf Ihrem Gerät</h2>
<p>Einige Funktionen speichern Daten ausschließlich in Ihrem Browser (Local Storage): die Farbeinstellung, der Stand der Mala, Ihre Meditationszeiten, die Umdrehungen des Mani-Rads und die angezündeten Butterlampen. Diese Daten werden nicht an uns übertragen. Sie können sie jederzeit in den Einstellungen Ihres Browsers löschen. Die Speicherung ist für die von Ihnen gewünschte Funktion erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG).</p>
<h2>Formulare und E-Mail</h2>
<p>Wenn Sie uns schreiben, verarbeiten wir Ihre Angaben, um Ihr Anliegen zu bearbeiten (Art. 6 Abs. 1 Buchst. b oder f DSGVO). Wir löschen sie, sobald sie nicht mehr gebraucht werden und keine Aufbewahrungspflichten bestehen. ${c.formEndpoint ? `Formulare werden über einen Dienstleister übermittelt: <mark>[bitte eintragen: Name, Anschrift und Datenschutzhinweise des Formulardienstes]</mark>.` : ''}</p>
<p>Angaben über religiöse Überzeugungen oder über die Gesundheit sind besonders geschützt (Art. 9 DSGVO). Bitte teilen Sie uns solche Angaben, auch über andere, nur mit, wenn Sie es ausdrücklich möchten und dazu berechtigt sind.</p>
<h2>Karte und Videos</h2>
<p>Die Karte von OpenStreetMap (OpenStreetMap Foundation, Großbritannien) und Videos von YouTube (Google Ireland Limited, Irland) werden erst geladen, wenn Sie darauf klicken. Dann wird Ihre IP-Adresse an den jeweiligen Anbieter übertragen. Rechtsgrundlage ist Ihre Einwilligung durch den Klick (Art. 6 Abs. 1 Buchst. a DSGVO).</p>
<h2>Ihre Rechte</h2>
<p>Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch. Eine Einwilligung können Sie jederzeit für die Zukunft widerrufen. Außerdem können Sie sich bei einer Datenschutzaufsichtsbehörde beschweren, in Sachsen-Anhalt bei der oder dem Landesbeauftragten für den Datenschutz Sachsen-Anhalt.</p>`;
