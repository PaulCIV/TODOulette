const App = () => {
  const handleClick = () => {
    console.log('Button clicked');
    alert('Button clicked');
  };

  // Adjustable size values
  const buttonStyle = {
    padding: '32px 64px',   // controls size
    fontSize: '100px',
    borderRadius: '8px',
    cursor: 'pointer'
  };

  return (
    <div>
      <button style={buttonStyle} onClick={handleClick}>
        React
      </button>
    </div>
  );
};

export default App;
