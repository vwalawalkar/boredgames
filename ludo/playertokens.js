.token {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 2px solid #fff;
    position: absolute;
    z-index: 10;
    display: flex;
    justify-content: center;
    align-items: center;
    font-size: 12px;
    cursor: pointer;
    box-shadow: 0 2px 5px rgba(0,0,0,0.4);
    transition: transform 0.2s ease;
}

.token:hover {
    transform: scale(1.2);
}

.token.playable {
    animation: pulse 0.8s infinite alternate;
    border-color: #000;
}

@keyframes pulse {
    from { transform: scale(1); }
    to { transform: scale(1.25); }
}

/* Slot Color Themes */
.token-red    { background: #e74c3c; }
.token-green  { background: #27ae60; }
.token-yellow { background: #f39c12; }
.token-blue   { background: #2980b9; }
