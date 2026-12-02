import { Link } from 'react-router-dom';
import { FiTrendingUp, FiTrendingDown } from 'react-icons/fi';

function StatCard({ 
  title, 
  value, 
  subtitle, 
  icon: Icon, 
  color = 'blue', 
  link, 
  trend,
  progress,
  editingGoal,
  goalInput,
  onGoalInputChange,
  onGoalClick,
  onSaveGoal,
  onCancelGoal,
  savingGoal
}) {
  const cardContent = (
    <div className={`stat-card stat-card-${color}`}>
      <div className="stat-card-header">
        <div className="stat-icon">
          {Icon && <Icon size={24} />}
        </div>
        <h3 className="stat-title">{title}</h3>
      </div>
      
      <div className="stat-value">{value}</div>
      
      {subtitle && (
        <div className="stat-subtitle">{subtitle}</div>
      )}
      
      {trend && (
        <div className={`stat-trend ${trend.direction}`}>
          {trend.direction === 'up' && <FiTrendingUp size={14} />}
          {trend.direction === 'down' && <FiTrendingDown size={14} />}
          <span>{trend.label}</span>
        </div>
      )}
      
      {progress !== undefined && (
        <div className="stat-progress">
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ width: `${Math.min(progress, 100)}%` }}
            />
          </div>
          
          {editingGoal ? (
            <div className="goal-editor">
              <input
                type="number"
                className="goal-input"
                value={goalInput}
                onChange={(e) => onGoalInputChange(e.target.value)}
                placeholder="Enter goal amount"
                disabled={savingGoal}
                autoFocus
              />
              <button 
                className="btn-save-goal" 
                onClick={onSaveGoal}
                disabled={savingGoal}
              >
                {savingGoal ? '...' : '✓'}
              </button>
              <button 
                className="btn-cancel-goal" 
                onClick={onCancelGoal}
                disabled={savingGoal}
              >
                ✕
              </button>
            </div>
          ) : (
            <div 
              className="progress-label clickable" 
              onDoubleClick={onGoalClick}
              title="Double-click to edit goal"
            >
              {progress >= 100 ? '✅ Goal Achieved! (100%)' : `${progress}% of goal`}
            </div>
          )}
        </div>
      )}
    </div>
  );

  if (link) {
    return (
      <Link to={link} className="stat-card-link">
        {cardContent}
      </Link>
    );
  }

  return cardContent;
}

export default StatCard;
