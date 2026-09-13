import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';

export default function InvitePanel({ room }) {
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/room/${room.code}`;

  function copyLink() {
    navigator.clipboard.writeText(link).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  return (
    <div className="panel invite-panel">
      <h3>Invite</h3>
      <div className="invite-code">{room.code}</div>
      <div className="qr-wrap">
        <QRCodeSVG value={link} size={128} bgColor="#ffffff" fgColor="#1c1032" />
      </div>
      <button className="btn small" onClick={copyLink}>{copied ? 'Copied!' : 'Copy invite link'}</button>
      {room.hasPassword && <div className="badge">🔒 Password protected</div>}
      {room.requireApproval && <div className="badge">✅ Join approval on</div>}
    </div>
  );
}
