export default function JoinApprovalModal({ requests, onRespond }) {
  if (!requests.length) return null;
  return (
    <div className="modal-overlay">
      <div className="modal">
        <h3>Join requests</h3>
        {requests.map((r) => (
          <div className="join-request-row" key={r.reqId}>
            <span>{r.name} wants to join</span>
            <div>
              <button className="btn small" onClick={() => onRespond(r.reqId, true)}>Approve</button>
              <button className="btn small ghost" onClick={() => onRespond(r.reqId, false)}>Deny</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
