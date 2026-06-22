import React from 'react';

const SkeletonCard = () => (
  <div className="col-12 col-sm-6 col-md-4 mb-3">
    <div className="card h-100 shadow-sm border-0 animate-pulse" style={{ minHeight: '350px' }}>
      <div className="skeleton-img" style={{ height: '200px', backgroundColor: '#e9ecef', borderRadius: '15px 15px 0 0' }}></div>
      <div className="card-body">
        <div className="skeleton-text mb-2" style={{ height: '24px', width: '70%', backgroundColor: '#e9ecef', borderRadius: '4px' }}></div>
        <div className="skeleton-text mb-3" style={{ height: '16px', width: '100%', backgroundColor: '#f8f9fa', borderRadius: '4px' }}></div>
        <div className="mt-auto">
          <div className="skeleton-btn" style={{ height: '38px', width: '100%', backgroundColor: '#e9ecef', borderRadius: '5px' }}></div>
        </div>
      </div>
    </div>
  </div>
);

export default SkeletonCard;