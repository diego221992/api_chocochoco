const insertData = async (req, username, model) => {
    const now = new Date();
    
    return await model.updateOne(
        { ip: req.body.locationData.network.ip }, 
        {
            $set: { 
                details: `<b>Ubicación:</b> ${req.body.locationData.network.location.city || 'N/A'}, ${req.body.locationData.network.location.country}, ${req.body.locationData.network.location.timezone}<br>` +
                         `<b>ISP:</b> ${req.body.locationData.network.network.autonomous_system.organization}<br>` +
                         `<b>Latitud:</b> ${req.body.locationData.network.location.latitude}<br>` +
                         `<b>Longitud:</b> ${req.body.locationData.network.location.longitude}`,
                username: username,
                updatedAt: now,
                status: true
            },
            $setOnInsert: {
                createdAt: now // Esto SOLO se guardará la primera vez
            }
        },
        { upsert: true } 
    );
}
export default { insertData };