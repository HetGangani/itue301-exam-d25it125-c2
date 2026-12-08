export default function AgentPanel() {
  return (
    <section className="page-container">
      <div className="card">
        <h1>Agent Panel</h1>
        <p className="subtitle">
          Delivery agent workspace (lazy-loaded route for parcel status updates and hub controls).
        </p>

        <div className="agent-placeholder-grid">
          <div className="placeholder-box">
            <h2>Parcel Status Updates</h2>
            <p>
              Placeholder for advancing parcels along the workflow: booked → in-transit →
              out-for-delivery → delivered.
            </p>
          </div>

          <div className="placeholder-box">
            <h2>Hub Operational Controls</h2>
            <p>Placeholder for toggling hub operational availability.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
